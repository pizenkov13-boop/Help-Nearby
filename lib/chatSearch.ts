import { mergeOrganizations } from "@/lib/mergeOrganizations";
import { isConfidentlyOpen } from "@/lib/confidentOpenStatus";
import { RADIUS_TIERS_STANDARD } from "@/lib/smartRadius";
import type { Category, Organization, UserLocation } from "@/lib/types";

/** Pure (no server-only imports) so it can be unit-tested with injected sources. */

export type SourceLabel = "Supabase" | "OSM" | "HDX" | "GDHO" | "ReliefWeb";

const SOURCE_RANK: Record<SourceLabel, number> = {
  Supabase: 0,
  OSM: 1,
  HDX: 2,
  GDHO: 2,
  ReliefWeb: 2,
};

export const CHAT_SEARCH_TIMEOUT_MS = 6000;
export const CHAT_SEARCH_MAX_RESULTS = 10;
export const CHAT_OVERPASS_RADIUS_METERS = 8000;
export const CHAT_EXPANDED_RADIUS_METERS = RADIUS_TIERS_STANDARD[1]!;

export interface GeocodedPlace {
  lat: number;
  lng: number;
  country: string | null;
  countryCode: string | null;
  /** True when the query itself is a country (no point searching OSM around its centroid). */
  isCountry: boolean;
}

export interface ChatSearchDeps {
  geocode(place: string): Promise<GeocodedPlace | null>;
  reverse(
    location: UserLocation,
  ): Promise<{ country: string; countryCode: string | null } | null>;
  supabase(args: {
    country: string | null;
    city: string | null;
    category: Category | null;
    location: UserLocation | null;
    radiusMeters: number;
  }): Promise<Organization[]>;
  /** HDX + GDHO + ReliefWeb for a country, as three labelled batches. */
  verified(
    country: string,
    countryCode: string | null,
  ): Promise<{ hdx: Organization[]; gdho: Organization[]; reliefweb: Organization[] }>;
  overpass(
    location: UserLocation,
    category: Category | null,
    radiusMeters: number,
  ): Promise<Organization[]>;
}

export interface ChatSearchInput {
  place: string | null;
  category: Category | null;
  openNow?: boolean;
  clientLocation: UserLocation | null;
  clientCountry: string | null;
}

export interface ChatSearchOrg {
  name: string;
  address: string;
  hours: string;
  category: string;
  city: string;
  country: string;
  phone: string;
  website: string;
  verified: boolean;
  source: SourceLabel;
  distance: string;
  /** OCHA entries are country-level: exact office address is not confirmed. */
  countryLevel: boolean;
  /** Set when the entry only came from the page's own results (origin not tracked). */
  fromPage?: boolean;
}

export interface ChatSearchResult {
  organizations: ChatSearchOrg[];
  /** Raw result counts per source (before merge/dedupe), for logging only. */
  counts: Record<"supabase" | "osm" | "hdx" | "gdho" | "reliefweb", number>;
  place: GeocodedPlace | null;
  country: string | null;
  searched: boolean;
  placeStatus: "resolved" | "unresolved" | "error" | "not-needed";
  radiusMeters: number;
  providerFailed: boolean;
  expandedFromRadiusMeters: number | null;
  emptyExpandedFromRadiusMeters: number | null;
}

async function settle<T>(
  promise: Promise<T>,
  fallback: T,
  timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), timeoutMs);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function distanceValue(distance: string): number {
  const match = distance.match(/^([\d.]+)\s*(mi|ft)?/i);
  if (!match) return 9999;
  const value = Number(match[1]);
  return match[2]?.toLowerCase() === "ft" ? value / 5280 : value;
}

export async function searchAllSources(
  input: ChatSearchInput,
  deps: ChatSearchDeps,
  options: {
    timeoutMs?: number;
    geocodeTimeoutMs?: number;
    limit?: number;
    radiusMeters?: number;
    resolvedPlace?: GeocodedPlace;
  } = {},
): Promise<ChatSearchResult> {
  const timeoutMs = options.timeoutMs ?? CHAT_SEARCH_TIMEOUT_MS;
  const geocodeTimeoutMs = options.geocodeTimeoutMs ?? timeoutMs;
  const limit = options.limit ?? CHAT_SEARCH_MAX_RESULTS;
  const counts = { supabase: 0, osm: 0, hdx: 0, gdho: 0, reliefweb: 0 };
  const radiusMeters = options.radiusMeters ?? CHAT_OVERPASS_RADIUS_METERS;

  // 1. Resolve the place to coordinates + country (client coordinates are the fallback).
  let place: GeocodedPlace | null = options.resolvedPlace ?? null;
  let location: UserLocation | null = null;
  let country: string | null = null;
  let countryCode: string | null = null;
  let geocodeFailed = false;

  if (input.place && !place) {
    const geocodeResult = await settleWithStatus(deps.geocode(input.place), null, geocodeTimeoutMs);
    place = geocodeResult.value;
    geocodeFailed = geocodeResult.failed;
  }
  if (place) {
    location = { lat: place.lat, lng: place.lng };
    country = place.country;
    countryCode = place.countryCode;
  } else if (input.clientLocation) {
    location = input.clientLocation;
  }

  if (!country && !input.place && input.clientCountry) {
    country = input.clientCountry;
  }
  if (!country && location) {
    const reverse = await settle(deps.reverse(location), null, timeoutMs);
    if (reverse) {
      country = reverse.country;
      countryCode = reverse.countryCode;
    }
  }

  const searched = Boolean(input.place || location || country);
  if (!searched) {
    return { organizations: [], counts, place, country, searched, placeStatus: input.place ? (geocodeFailed ? "error" : "unresolved") : "not-needed", radiusMeters, providerFailed: geocodeFailed, expandedFromRadiusMeters: null, emptyExpandedFromRadiusMeters: null };
  }

  // 2. Query every source in parallel; each fails independently.
  const city = !country ? input.place : null;
  const emptyVerified = { hdx: [], gdho: [], reliefweb: [] };

  const [supabaseResult, verifiedResult, overpassResult] = await Promise.all([
    settleWithStatus(deps.supabase({ country, city, category: input.category, location, radiusMeters }), [] as Organization[], timeoutMs),
    country
      ? settleWithStatus(deps.verified(country, countryCode), emptyVerified, timeoutMs)
      : Promise.resolve({ value: emptyVerified, failed: false }),
    location && !place?.isCountry
      ? settleWithStatus(deps.overpass(location, input.category, radiusMeters), [] as Organization[], timeoutMs)
      : Promise.resolve({ value: [] as Organization[], failed: false }),
  ]);
  const supabase = supabaseResult.value;
  const verified = verifiedResult.value;
  const overpass = overpassResult.value;
  const queriedSourceFailures = [supabaseResult.failed];
  if (country) queriedSourceFailures.push(verifiedResult.failed);
  if (location && !place?.isCountry) queriedSourceFailures.push(overpassResult.failed);
  const allQueriedSourcesFailed = queriedSourceFailures.length > 0 && queriedSourceFailures.every(Boolean);
  const providerFailed = geocodeFailed || allQueriedSourcesFailed;

  // Pharmacies are only relevant when the user asked for medical help.
  const osm =
    input.category === "medical"
      ? overpass
      : overpass.filter((org) => !/\bpharmacy\b/i.test(org.description));

  const matchesCategory = (org: Organization) =>
    !input.category ||
    org.categories?.includes(input.category) ||
    org.category === input.category;
  const matchingSupabase = supabase.filter(matchesCategory);
  const matchingOsm = osm.filter(matchesCategory);
  const matchingVerified = {
    hdx: verified.hdx.filter(matchesCategory),
    gdho: verified.gdho.filter(matchesCategory),
    reliefweb: verified.reliefweb.filter(matchesCategory),
  };

  counts.supabase = matchingSupabase.length;
  counts.osm = matchingOsm.length;
  counts.hdx = matchingVerified.hdx.length;
  counts.gdho = matchingVerified.gdho.length;
  counts.reliefweb = matchingVerified.reliefweb.length;

  // 3. Merge (Supabase wins duplicates, then OSM, then OCHA), tag sources, cap at `limit`.
  const labels = new Map<Organization, SourceLabel>();
  for (const org of matchingSupabase) labels.set(org, "Supabase");
  for (const org of matchingOsm) labels.set(org, "OSM");
  for (const org of matchingVerified.hdx) labels.set(org, "HDX");
  for (const org of matchingVerified.gdho) labels.set(org, "GDHO");
  for (const org of matchingVerified.reliefweb) labels.set(org, "ReliefWeb");

  const merged = mergeOrganizations(matchingSupabase, [
    ...matchingOsm,
    ...matchingVerified.reliefweb,
    ...matchingVerified.hdx,
    ...matchingVerified.gdho,
  ]);

  const ranked = merged
    .map((org) => ({ org, source: labels.get(org) ?? ("Supabase" as SourceLabel) }))
    .filter(({ org }) => (!input.openNow || isConfidentlyOpen(org)) && (!location || distanceValue(org.distance) <= radiusMeters / 1609.344))
    .sort((a, b) => {
      const byDistance = distanceValue(a.org.distance) - distanceValue(b.org.distance);
      if (byDistance !== 0) return byDistance;
      return SOURCE_RANK[a.source] - SOURCE_RANK[b.source];
    })
    .slice(0, limit);

  const organizations = ranked.map(({ org, source }) => ({
    name: org.name,
    address: org.address,
    hours: org.hoursRaw,
    category: org.category,
    city: org.city,
    country: org.country,
    phone: org.phone,
    website: org.website,
    verified: org.verified,
    source,
    distance: location ? org.distance : "",
    countryLevel: SOURCE_RANK[source] === 2,
  }));

  return { organizations, counts, place, country, searched, placeStatus: place ? "resolved" : input.place ? (geocodeFailed ? "error" : "unresolved") : "not-needed", radiusMeters, providerFailed, expandedFromRadiusMeters: null, emptyExpandedFromRadiusMeters: null };
}

async function settleWithStatus<T>(promise: Promise<T>, fallback: T, timeoutMs: number): Promise<{ value: T; failed: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  try {
    const value = await Promise.race([
      promise,
      new Promise<T>((resolve) => { timer = setTimeout(() => { timedOut = true; resolve(fallback); }, timeoutMs); }),
    ]);
    return { value, failed: timedOut };
  } catch {
    return { value: fallback, failed: true };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
