import "server-only";

import {
  searchAllSources,
  type ChatSearchDeps,
  type ChatSearchInput,
  type ChatSearchResult,
  type GeocodedPlace,
} from "@/lib/chatSearch";
import { fetchOrganizations } from "@/lib/data";
import {
  nominatimReverse,
  nominatimSearchDetailed,
  nominatimSearchPlaces,
  resolvePlaceCoordinates,
} from "@/lib/nominatim.server";
import { fetchNearbyOverpassOrganizations } from "@/lib/overpass.server";
import { getSupabaseConfigStatus } from "@/lib/supabase";
import { fetchVerifiedCountryDirectory } from "@/lib/verifiedNearby.server";

const GEOCODE_TIMEOUT_MS = 2500;
const CHAT_GEOCODE_TIMEOUT_MS = 6500;
// Overpass can take 10 s before the 9 s Nominatim fallback starts.
const CHAT_SOURCE_TIMEOUT_MS = 21000;

async function geocodePlace(place: string): Promise<GeocodedPlace | null> {
  const parts = place.split(",").map((part) => part.trim()).filter(Boolean);
  const cityFallback = parts.length > 1 ? parts.at(-1)! : place.trim();
  const candidates = [...new Set([place.trim(), cityFallback])];

  let geocoderResponded = false;
  for (const candidate of candidates) {
    try {
      const detailed = await nominatimSearchDetailed(candidate, GEOCODE_TIMEOUT_MS);
      geocoderResponded = true;
      if (detailed) return detailed;
    } catch {
      // Nominatim can be rate-limited or temporarily unavailable; continue to Photon below.
    }
    try {
      const places = await nominatimSearchPlaces(
        candidate,
        1,
        /[\u0400-\u04ff]/i.test(candidate) ? "ru" : "en",
        3000,
      );
      if (places !== null) geocoderResponded = true;
      const first = places?.[0];
      if (first) {
        return {
          names: [first.name],
          lat: first.lat,
          lng: first.lng,
          country: first.country,
          countryCode: first.countryCode,
          isCountry: Boolean(first.country && first.name.toLocaleLowerCase() === first.country.toLocaleLowerCase()),
        };
      }
    } catch {
      // Photon and Nominatim failures are handled as unresolved geocoding below.
    }
  }

  // Keep the city-only known-city/spelling fallback when both direct geocoders return no result.
  try {
    const coords = await Promise.race([
      resolvePlaceCoordinates(cityFallback),
      new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), CHAT_GEOCODE_TIMEOUT_MS),
      ),
    ]);
    if (coords) {
      const reverse = await nominatimReverse(coords.lat, coords.lng).catch(() => null);
      return {
        ...coords,
        country: reverse?.country ?? null,
        countryCode: reverse?.countryCode ?? null,
        isCountry: false,
      };
    }
  } catch {
    // Do not let one geocoder failure cancel the chat search.
  }
  if (!geocoderResponded) throw new Error("Place lookup unavailable");
  return null;
}

const defaultDeps: ChatSearchDeps = {
  geocode: geocodePlace,
  supabase: (args) => {
    if (!getSupabaseConfigStatus().configured) {
      throw new Error("Chat catalog is not configured");
    }
    return fetchOrganizations(args.country ? null : args.location, {
      country: args.country ?? undefined,
      radiusMeters: args.country ? undefined : args.radiusMeters,
      strict: true,
    });
  },
  verified: (country, countryCode) =>
    fetchVerifiedCountryDirectory(country, countryCode, 5500, true),
  overpass: (location, _category, radius) =>
    fetchNearbyOverpassOrganizations(location.lat, location.lng, radius),
};

/** Searches Supabase, OCHA sources and OSM itself; logs per-source counts only. */
export async function searchForChat(
  input: ChatSearchInput,
): Promise<ChatSearchResult> {
  const result = await searchAllSources(input, defaultDeps, {
    timeoutMs: CHAT_SOURCE_TIMEOUT_MS,
    geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
  });
  const { counts } = result;
  console.log(
    `[chat] sources: supabase=${counts.supabase} osm=${counts.osm} hdx=${counts.hdx} gdho=${counts.gdho} reliefweb=${counts.reliefweb} providerFailed=${result.providerFailed} radius=${result.radiusMeters} returned=${result.organizations.length}`,
  );
  return result;
}
