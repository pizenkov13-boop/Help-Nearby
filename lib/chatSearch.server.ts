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
import { fetchChatOverpassForCategory, fetchChatOverpassOrganizations } from "@/lib/overpass.server";
import { getSupabaseConfigStatus } from "@/lib/supabase";
import { fetchVerifiedCountryDirectory } from "@/lib/verifiedNearby.server";

const GEOCODE_TIMEOUT_MS = 2500;
const CHAT_GEOCODE_TIMEOUT_MS = 9000;

async function geocodePlace(place: string): Promise<GeocodedPlace | null> {
  const parts = place.split(",").map((part) => part.trim()).filter(Boolean);
  const cityFallback = parts.length > 1 ? parts.at(-1)! : place.trim();
  const candidates = [...new Set([place.trim(), cityFallback])];

  for (const candidate of candidates) {
    try {
      const detailed = await nominatimSearchDetailed(candidate, GEOCODE_TIMEOUT_MS);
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
      const first = places?.[0];
      if (first) {
        return {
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
  return null;
}

const defaultDeps: ChatSearchDeps = {
  geocode: geocodePlace,
  reverse: (location) => nominatimReverse(location.lat, location.lng),
  supabase: (args) => {
    if (!getSupabaseConfigStatus().configured) {
      throw new Error("Chat catalog is not configured");
    }
    return fetchCatalogForChat(args);
  },
  verified: (country, countryCode) =>
    fetchVerifiedCountryDirectory(country, countryCode),
  overpass: (location, category, radius) =>
    category
      ? fetchChatOverpassForCategory(location.lat, location.lng, radius, category)
      : fetchChatOverpassOrganizations(location.lat, location.lng, radius),
};

/** Searches Supabase, OCHA sources and OSM itself; logs per-source counts only. */
export async function searchForChat(
  input: ChatSearchInput,
): Promise<ChatSearchResult> {
  const result = await searchAllSources(input, defaultDeps, {
    timeoutMs: 5000,
    geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
  });
  let finalResult = result;
  if (result.placeStatus === "resolved" && !result.providerFailed && result.organizations.length === 0) {
    const expanded = await searchAllSources(input, defaultDeps, {
      radiusMeters: CHAT_EXPANDED_RADIUS_METERS,
      timeoutMs: 5000,
      geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
      resolvedPlace: result.place ?? undefined,
    });
    const expandedOrganizations = [...expanded.organizations]
      .sort((a, b) => distanceMiles(a.distance) - distanceMiles(b.distance))
      .slice(0, 1);
    finalResult = {
      ...expanded,
      organizations: expandedOrganizations,
      expandedFromRadiusMeters: expandedOrganizations.length > 0 ? result.radiusMeters : null,
      emptyExpandedFromRadiusMeters: expandedOrganizations.length === 0 ? result.radiusMeters : null,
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
