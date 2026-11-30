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
  nominatimSearchPlaces,
  resolvePlaceCoordinates,
} from "@/lib/nominatim.server";
import { fetchChatOverpassForCategory } from "@/lib/overpass.server";
import { fetchVerifiedCountryDirectory } from "@/lib/verifiedNearby.server";

const GEOCODE_TIMEOUT_MS = 4000;
const CHAT_GEOCODE_TIMEOUT_MS = 15000;

async function geocodePlace(place: string): Promise<GeocodedPlace | null> {
  let value: GeocodedPlace | null = null;
  try {
    value = await nominatimSearchDetailed(place, GEOCODE_TIMEOUT_MS);
  } catch {
    // Nominatim can be rate-limited or temporarily unavailable; continue to Photon below.
  }
  if (!value) {
    try {
      const places = await nominatimSearchPlaces(
        place,
        1,
        /[\u0400-\u04ff]/i.test(place) ? "ru" : "en",
        6000,
      );
      const first = places?.[0];
      if (first) {
        value = {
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
  if (!value) {
    // Preserve the known-city and spelling-variant fallback if both direct geocoders return no result.
    try {
      const coords = await Promise.race([
        resolvePlaceCoordinates(place),
        new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), CHAT_GEOCODE_TIMEOUT_MS),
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
    } catch {
      // Do not let one geocoder failure cancel the chat search.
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
  const result = await searchAllSources(input, defaultDeps, {
    geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
  });
  let finalResult = result;
  if (result.placeStatus === "resolved" && !result.providerFailed && result.organizations.length === 0) {
    const expanded = await searchAllSources(input, defaultDeps, {
      radiusMeters: CHAT_EXPANDED_RADIUS_METERS,
      geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
      resolvedPlace: result.place ?? undefined,
    });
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
