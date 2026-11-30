import test from "node:test";
import assert from "node:assert/strict";
import {
  deduplicatePlaceSuggestions,
  nominatimSearchPlaces,
  type PlaceSuggestion,
} from "../lib/nominatim.server";

test("deduplicates same-name places by country code or nearby coordinates", () => {
  const places: PlaceSuggestion[] = [
    { name: "Paris, France", lat: 48.85, lng: 2.35, country: "France", countryCode: "FR" },
    { name: "paris, FRANCE", lat: 45.5, lng: 4.8, country: "France", countryCode: "fr" },
    { name: "Springfield, United States", lat: 39.8, lng: -89.6, country: "United States", countryCode: "US" },
    { name: "springfield, Canada", lat: 39.85, lng: -89.55, country: "Canada", countryCode: "CA" },
    { name: "Berlin, Germany", lat: 52.52, lng: 13.4, country: "Germany", countryCode: "DE" },
  ];

  assert.deepEqual(
    deduplicatePlaceSuggestions(places, 5).map((place) => place.name),
    ["Paris, France", "Springfield, United States", "Berlin, Germany"],
  );
});

test("uses Photon with requested count and language when Nominatim has no results", async () => {
  const original = globalThis.fetch;
  const requests: URL[] = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    requests.push(url);
    if (url.hostname === "nominatim.openstreetmap.org") {
      assert.equal(url.searchParams.get("limit"), "4");
      return new Response(JSON.stringify([]), { status: 200 });
    }
    assert.equal(url.hostname, "photon.komoot.io");
    assert.equal(url.searchParams.get("limit"), "2");
    assert.equal(url.searchParams.get("lang"), "ru");
    return new Response(JSON.stringify({
      features: [
        {
          geometry: { coordinates: [37.6173, 55.7558] },
          properties: { name: "Москва", city: "Москва", country: "Россия", countrycode: "RU" },
        },
        {
          geometry: { coordinates: [37.62, 55.75] },
          properties: { name: "Москва", country: "Россия", countrycode: "RU" },
        },
      ],
    }), { status: 200 });
  };

  try {
    const results = await nominatimSearchPlaces("photon fallback unit 801", 2, "ru", 1000);
    assert.equal(requests.length, 2);
    assert.deepEqual(results, [{
      name: "Москва, Россия",
      lat: 55.7558,
      lng: 37.6173,
      country: "Россия",
      countryCode: "RU",
    }]);
  } finally {
    globalThis.fetch = original;
  }
});

test("retries Photon without a language preference when that language is unsupported", async () => {
  const original = globalThis.fetch;
  const photonRequests: URL[] = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.hostname === "nominatim.openstreetmap.org") {
      return new Response(JSON.stringify([]), { status: 200 });
    }
    photonRequests.push(url);
    if (url.searchParams.has("lang")) return new Response("unsupported language", { status: 400 });
    return new Response(JSON.stringify({
      features: [{
        geometry: { coordinates: [2.35, 48.85] },
        properties: { name: "Paris", country: "France", countrycode: "FR" },
      }],
    }), { status: 200 });
  };

  try {
    const results = await nominatimSearchPlaces("photon language fallback 803", 1, "ar", 1000);
    assert.equal(photonRequests.length, 2);
    assert.equal(photonRequests[0]!.searchParams.get("lang"), "ar");
    assert.equal(photonRequests[1]!.searchParams.has("lang"), false);
    assert.equal(results?.[0]?.name, "Paris, France");
  } finally {
    globalThis.fetch = original;
  }
});

test("does not cache when both geocoding providers fail", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    throw new Error("simulated provider failure");
  };
  try {
    const query = "uncached provider failure 802";
    assert.equal(await nominatimSearchPlaces(query, 1, "en", 1000), null);
    assert.equal(await nominatimSearchPlaces(query, 1, "en", 1000), null);
    assert.equal(calls, 4);
  } finally {
    globalThis.fetch = original;
  }
});
