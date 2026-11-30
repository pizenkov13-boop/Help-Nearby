import "server-only";

import {
  searchAllSources,
  CHAT_EXPANDED_RADIUS_METERS,
  type ChatSearchDeps,
  type ChatSearchInput,
  type ChatSearchResult,
  type GeocodedPlace,
} from "@/lib/chatSearch";
import { fetchCatalogForChat } from "@/lib/data";
import {
  nominatimReverse,
  nominatimSearchDetailed,
  resolvePlaceCoordinates,
} from "@/lib/nominatim.server";
import { fetchChatOverpassForCategory } from "@/lib/overpass.server";
import { fetchVerifiedCountryDirectory } from "@/lib/verifiedNearby.server";

const GEOCODE_TIMEOUT_MS = 4000;

async function geocodePlace(place: string): Promise<GeocodedPlace | null> {
  let value: GeocodedPlace | null = null;
  value = await nominatimSearchDetailed(place, GEOCODE_TIMEOUT_MS);
  if (!value) {
    // Typos and Cyrillic spellings: reuse the existing multi-candidate resolver.
    const coords = await Promise.race([
      resolvePlaceCoordinates(place),
      new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), GEOCODE_TIMEOUT_MS),
      ),
    ]);
    if (coords) {
      const reverse = await nominatimReverse(coords.lat, coords.lng).catch(
        () => null,
      );
      value = {
        ...coords,
        country: reverse?.country ?? null,
        countryCode: reverse?.countryCode ?? null,
        isCountry: false,
      };
    }
  }
  return value;
}

const defaultDeps: ChatSearchDeps = {
  geocode: geocodePlace,
  reverse: (location) => nominatimReverse(location.lat, location.lng),
  supabase: (args) => fetchCatalogForChat(args),
  verified: (country, countryCode) =>
    fetchVerifiedCountryDirectory(country, countryCode),
  overpass: (location, category, radius) =>
    fetchChatOverpassForCategory(location.lat, location.lng, radius, category),
};

/** Searches Supabase, OCHA sources and OSM itself; logs per-source counts only. */
export async function searchForChat(
  input: ChatSearchInput,
): Promise<ChatSearchResult> {
  const result = await searchAllSources(input, defaultDeps);
  let finalResult = result;
  if (result.placeStatus === "resolved" && !result.providerFailed && result.organizations.length === 0) {
    const expanded = await searchAllSources(input, defaultDeps, { radiusMeters: CHAT_EXPANDED_RADIUS_METERS });
    finalResult = {
      ...expanded,
      organizations: [...expanded.organizations].sort((a, b) => distanceMiles(a.distance) - distanceMiles(b.distance)).slice(0, 1),
      expandedFromRadiusMeters: result.radiusMeters,
    };
  }
  const { counts } = finalResult;
  console.log(
    `[chat] sources: supabase=${counts.supabase} osm=${counts.osm} hdx=${counts.hdx} gdho=${counts.gdho} reliefweb=${counts.reliefweb} geocoded=${finalResult.place ? "yes" : "no"} providerFailed=${finalResult.providerFailed ? "yes" : "no"} radius=${finalResult.radiusMeters} returned=${finalResult.organizations.length}`,
  );
  return finalResult;
}

function distanceMiles(value: string): number {
  const match = value.match(/^([\d.]+)\s*(mi|ft)?/i);
  if (!match) return Number.POSITIVE_INFINITY;
  const amount = Number(match[1]);
  return match[2]?.toLowerCase() === "ft" ? amount / 5280 : amount;
}
