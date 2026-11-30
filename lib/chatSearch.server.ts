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
  nominatimSearchDetailed,
  photonSearchPlaces,
} from "@/lib/nominatim.server";
import { fetchNearbyOverpassOrganizations } from "@/lib/overpass.server";
import { getSupabaseConfigStatus } from "@/lib/supabase";
import { fetchVerifiedCountryDirectory } from "@/lib/verifiedNearby.server";

const GEOCODE_TIMEOUT_MS = 2500;
const CHAT_GEOCODE_TIMEOUT_MS = 6500;
// Overpass can take 10 s before the 9 s Nominatim fallback starts.
const CHAT_SOURCE_TIMEOUT_MS = 21000;

const KNOWN_CITIES: GeocodedPlace[] = [
  { lat: 51.5074, lng: -0.1278, country: "United Kingdom", countryCode: "GB", isCountry: false, names: ["London", "Лондон"] },
  { lat: 55.7558, lng: 37.6173, country: "Russia", countryCode: "RU", isCountry: false, names: ["Moscow", "Москва"] },
  { lat: 59.9311, lng: 30.3609, country: "Russia", countryCode: "RU", isCountry: false, names: ["Saint Petersburg", "Санкт-Петербург"] },
  { lat: 55.0084, lng: 82.9357, country: "Russia", countryCode: "RU", isCountry: false, names: ["Novosibirsk", "Новосибирск"] },
  { lat: 40.7128, lng: -74.006, country: "United States", countryCode: "US", isCountry: false, names: ["New York", "New York City", "Нью-Йорк", "Нью-Йорка"] },
];

function placeNameForms(value: string): string[] {
  const normalized = value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const forms = [normalized];
  if (/^[а-яё]{6,}$/iu.test(normalized)) {
    const stem = normalized.replace(/(?:ами|ями|ах|ях|ом|ем|е|у|а)$/u, "");
    if (stem.length >= 5) forms.push(stem);
  }
  return forms.filter(Boolean);
}

function differsByAtMostOneLetter(left: string, right: string): boolean {
  if (left === right) return true;
  if (Math.min(left.length, right.length) < 5 || Math.abs(left.length - right.length) > 1) return false;
  const [short, long] = left.length <= right.length ? [left, right] : [right, left];
  const index = [...short].findIndex((letter, i) => letter !== long[i]);
  if (index < 0) return true;
  return short.slice(index + (short.length === long.length ? 1 : 0)) === long.slice(index + 1);
}

function placeMatchesCandidate(query: string, names: string[]): boolean {
  const [head, ...qualifiers] = query.split(",").map((part) => part.trim()).filter(Boolean);
  if (!head) return false;
  const parts = names.flatMap((name) => name.split(","));
  return [head, ...qualifiers].every((part, index) => placeNameForms(part).some((form) =>
    parts.some((name) => placeNameForms(name).some((candidate) =>
      index === 0 ? differsByAtMostOneLetter(form, candidate) : form === candidate))));
}

function knownCity(place: string): GeocodedPlace | undefined {
  if (place.includes(",")) return undefined;
  const matches = KNOWN_CITIES.filter((city) => placeMatchesCandidate(place, city.names ?? []));
  return matches.length === 1 ? matches[0] : undefined;
}

async function geocodePlace(place: string): Promise<GeocodedPlace | null> {
  const parts = place.split(",").map((part) => part.trim()).filter(Boolean);
  const cityFallback = parts.length > 1 ? parts.at(-1)! : place.trim();
  const candidates = [...new Set([place.trim(), cityFallback])];
  // For an unqualified name, use the existing canonical city and its aliases rather
  // than searching a misspelling that can resolve to a different locality.
  const known = knownCity(place);
  if (known && !known.names?.some((name) => placeNameForms(name).some((form) => placeNameForms(place).includes(form)))) return known;

  let geocoderResponded = false;
  for (const candidate of candidates) {
    try {
      const detailed = await nominatimSearchDetailed(candidate, GEOCODE_TIMEOUT_MS, (names) => placeMatchesCandidate(candidate, names));
      geocoderResponded = true;
      if (detailed) return detailed;
    } catch {
      // Nominatim can be rate-limited or temporarily unavailable; continue to Photon below.
    }
    try {
      const places = await photonSearchPlaces(
        candidate,
        5,
        /[\u0400-\u04ff]/i.test(candidate) ? "ru" : "en",
        3000,
      );
      if (places !== null) geocoderResponded = true;
      const first = places?.find(({ name }) => placeMatchesCandidate(candidate, [name]));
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

  if (known) return known;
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
  writtenPlace?: string | null,
): Promise<ChatSearchResult> {
  // A normalized AI name must not override a recognizable city the user actually typed.
  const known = writtenPlace && input.place && !input.place.includes(",") ? knownCity(writtenPlace) : undefined;
  const corrected = known && input.place && !placeMatchesCandidate(input.place, known.names ?? []) ? known : undefined;
  const deps = corrected ? { ...defaultDeps, geocode: async () => corrected } : defaultDeps;
  const result = await searchAllSources({ ...input, place: corrected?.names?.[0] ?? input.place }, deps, {
    timeoutMs: CHAT_SOURCE_TIMEOUT_MS,
    geocodeTimeoutMs: CHAT_GEOCODE_TIMEOUT_MS,
  });
  const { counts } = result;
  console.log(
    `[chat] sources: supabase=${counts.supabase} osm=${counts.osm} hdx=${counts.hdx} gdho=${counts.gdho} reliefweb=${counts.reliefweb} providerFailed=${result.providerFailed} radius=${result.radiusMeters} returned=${result.organizations.length}`,
  );
  return result;
}
