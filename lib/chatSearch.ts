import { mergeOrganizations } from "@/lib/mergeOrganizations";
import { filterOrganizations } from "@/lib/filterOrganizations";
import { validateOrganizationForNearby } from "@/lib/organizationCoordinates";
import { distanceMiles } from "@/lib/geo";
import { getMaxRadiusMeters, getRadiusTiers, getTierIndex, runSmartRadiusSearch } from "@/lib/smartRadius";
import type { Category, Organization, UserLocation } from "@/lib/types";

export type SourceLabel = "Supabase" | "OSM" | "HDX" | "GDHO" | "ReliefWeb";

export const CHAT_SEARCH_TIMEOUT_MS = 6000;
export const CHAT_SEARCH_MAX_RESULTS = 5;

export interface GeocodedPlace {
  lat: number;
  lng: number;
  country: string | null;
  countryCode: string | null;
  /** True when the query itself is a country (no point searching OSM around its centroid). */
  isCountry: boolean;
  names?: string[];
}

export interface ChatSearchDeps {
  geocode(place: string): Promise<GeocodedPlace | null>;
  supabase(args: {
    country: string | null;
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
  clientCountryCode?: string | null;
  clientPlace?: string | null;
  radiusMeters?: number | null;
  liteMode?: boolean;
}

export interface ChatSearchOrg {
  id: string;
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
  incomplete: boolean;
  countryCode: string | null;
}

function placeMatchesMap(place: string, mapPlace?: string | null, country?: string | null): boolean {
  const normalize = (value: string) => value.trim().normalize("NFC").toLocaleLowerCase();
  const withoutCountry = (value: string) => {
    const parts = value.split(",").map(normalize);
    if (parts.length > 1 && country && parts.at(-1) === normalize(country)) parts.pop();
    return parts.join(", ");
  };
  const target = withoutCountry(place);
  if (country && target === normalize(country)) return false;
  return Boolean(mapPlace && (
    withoutCountry(mapPlace) === target ||
    withoutCountry(mapPlace).split(", ").slice(0, 2).includes(target)
  ));
}

export async function searchAllSources(
  input: ChatSearchInput,
  deps: ChatSearchDeps,
  options: { timeoutMs?: number; geocodeTimeoutMs?: number; limit?: number } = {},
): Promise<ChatSearchResult> {
  const timeoutMs = options.timeoutMs ?? CHAT_SEARCH_TIMEOUT_MS;
  const liteMode = input.liteMode ?? false;
  const tiers = getRadiusTiers(liteMode);
  const counts = { supabase: 0, osm: 0, hdx: 0, gdho: 0, reliefweb: 0 };
  const directlyMatchesMap = Boolean(input.clientLocation &&
    (!input.place || placeMatchesMap(input.place, input.clientPlace, input.clientCountry)));
  const geocode = input.place && !directlyMatchesMap
    ? await settleWithStatus(() => deps.geocode(input.place!), null, options.geocodeTimeoutMs ?? timeoutMs)
    : { value: null, failed: false };
  const place = geocode.value;
  const matchesMap = directlyMatchesMap || Boolean(input.clientLocation && !place?.isCountry && place?.names?.some((name) =>
      placeMatchesMap(name, input.clientPlace, input.clientCountry)) &&
    (!input.clientCountryCode || !place.countryCode || input.clientCountryCode.toUpperCase() === place.countryCode.toUpperCase()));
  const location = matchesMap ? input.clientLocation : place?.isCountry ? null : place;
  const country = matchesMap ? input.clientCountry ?? place?.country ?? null : place?.country ?? null;
  const countryCode = matchesMap ? input.clientCountryCode ?? place?.countryCode ?? null : place?.countryCode ?? null;
  const fixedRadius = matchesMap && tiers.includes(input.radiusMeters ?? 0) ? input.radiusMeters! : null;
  const result: ChatSearchResult = {
    organizations: [], counts, place, country, countryCode,
    searched: Boolean(input.place || location),
    placeStatus: location || place ? "resolved" : geocode.failed ? "error" : input.place ? "unresolved" : "not-needed",
    radiusMeters: fixedRadius ?? tiers[0]!,
    providerFailed: geocode.failed,
    incomplete: false,
  };
  if (!location && !place?.isCountry) return result;

  const emptyVerified = { hdx: [] as Organization[], gdho: [] as Organization[], reliefweb: [] as Organization[] };
  const started = Date.now();
  const remaining = () => Math.max(1, timeoutMs - (Date.now() - started));
  const catalogPromise = settleWithStatus(() => deps.supabase({
    country, category: input.category, location, radiusMeters: fixedRadius ?? getMaxRadiusMeters(liteMode),
  }), [] as Organization[], remaining());
  // These directories have country-level records, so they cannot answer a nearby lookup.
  const verifiedPromise = !location && country
    ? settleWithStatus(() => deps.verified(country, countryCode), emptyVerified, remaining())
    : Promise.resolve({ value: emptyVerified, failed: true });

  let osm: Organization[] = [];
  let osmResponded = false;
  const sources = new Map<string, SourceLabel>();
  let latestRadius = result.radiusMeters;
  const fetchAtRadius = async (radiusMeters: number) => {
    const overpassPromise = location && (radiusMeters === result.radiusMeters || remaining() > 1)
      ? settleWithStatus(() => deps.overpass(location, input.category, radiusMeters), [] as Organization[], remaining())
      : Promise.resolve({ value: [] as Organization[], failed: true });
    const [catalog, overpass, directory] = await Promise.all([catalogPromise, overpassPromise, verifiedPromise]);
    if (!overpass.failed) {
      osmResponded = true;
      osm = overpass.value;
    }
    if (!overpass.failed || (!location || !catalog.failed)) latestRadius = radiusMeters;
    result.incomplete = location
      ? catalog.failed || overpass.failed || overpass.value.some((org) => org.partialSource)
      : catalog.failed || directory.failed;
    const nearby = (entries: Organization[]) => location
      ? entries.flatMap((org) => {
        const validated = validateOrganizationForNearby(org, location, radiusMeters);
        return validated ? [validated] : [];
      })
      : entries;

    const batches = [
      ["Supabase", "supabase", nearby(catalog.value)],
      ["OSM", "osm", nearby(osm)],
      ["ReliefWeb", "reliefweb", nearby(directory.value.reliefweb)],
      ["HDX", "hdx", nearby(directory.value.hdx)],
      ["GDHO", "gdho", nearby(directory.value.gdho)],
    ] as const;
    sources.clear();
    for (const [source, key, entries] of batches) {
      counts[key] = entries.length;
      for (const org of entries) if (!sources.has(org.id)) sources.set(org.id, source);
    }

    // A country directory with no local points cannot establish that a city search succeeded.
    result.providerFailed = catalog.failed && (location ? !osmResponded : directory.failed);
    return filterOrganizations(mergeOrganizations(
      batches[0][2],
      batches.slice(1).flatMap(([, , entries]) => entries),
    ), { category: input.category ?? "all", openNow: input.openNow ?? false, searchQuery: "" });
  };

  const found = location
    ? (await runSmartRadiusSearch(fetchAtRadius, {
      liteMode,
      startTierIndex: getTierIndex(result.radiusMeters, liteMode),
      autoExpand: fixedRadius === null,
      needsMoreVariety: input.category ? undefined : (organizations) =>
        new Set(organizations.map((org) => org.category)).size < 3,
    })).organizations
    : await fetchAtRadius(result.radiusMeters);
  if (location) {
    const distance = (org: Organization) => distanceMiles(location.lat, location.lng, org.lat, org.lng);
    found.sort((a, b) => distance(a) - distance(b));
  }
  result.radiusMeters = latestRadius;
  const limit = options.limit ?? CHAT_SEARCH_MAX_RESULTS;
  const nearestPerCategory = new Map<Category, Organization>();
  if (!input.category) {
    for (const org of found) {
      if (!nearestPerCategory.has(org.category)) nearestPerCategory.set(org.category, org);
    }
  }
  const featured = new Set([...nearestPerCategory.values()].slice(0, limit));
  for (const org of found) {
    if (featured.size >= limit) break;
    featured.add(org);
  }
  result.organizations = found.filter((org) => featured.has(org)).map((org) => {
    const source = sources.get(org.id) ?? "Supabase";
    return {
      id: org.id,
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
      countryLevel: !location && source !== "Supabase" && source !== "OSM",
    };
  });
  return result;
}

async function settleWithStatus<T>(
  fetcher: () => Promise<T>,
  fallback: T,
  timeoutMs: number,
): Promise<{ value: T; failed: boolean }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(fetcher).then((value) => ({ value, failed: false })),
      new Promise<{ value: T; failed: boolean }>((resolve) => {
        timer = setTimeout(() => resolve({ value: fallback, failed: true }), timeoutMs);
      }),
    ]);
  } catch {
    return { value: fallback, failed: true };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
