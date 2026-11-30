import assert from "node:assert/strict";
import test from "node:test";
import { searchAllSources, type ChatSearchDeps, type GeocodedPlace } from "../../lib/chatSearch";
import type { Organization } from "../../lib/types";

const place: GeocodedPlace = { lat: 43.71, lng: 7.26, country: "France", countryCode: "FR", isCountry: false };
const emptyVerified = { hdx: [], gdho: [], reliefweb: [] };

function org(overrides: Partial<Organization>): Organization {
  return {
    id: "fixture",
    slug: "fixture",
    name: "Fixture Organization",
    category: "food",
    categories: ["food"],
    country: "France",
    city: "Nice",
    lat: 43.71,
    lng: 7.26,
    distance: "0.2 mi",
    rating: 0,
    address: "Fixture address",
    phone: "",
    email: "",
    website: "",
    description: "",
    hours: {},
    hoursRaw: "",
    openNow: false,
    verified: true,
    ...overrides,
  };
}

function deps(overrides: Partial<ChatSearchDeps>): ChatSearchDeps {
  return {
    geocode: async () => place,
    reverse: async () => null,
    supabase: async () => [],
    verified: async () => emptyVerified,
    overpass: async () => [],
    ...overrides,
  };
}

test("category is enforced for catalog, OSM, and country directory results", async () => {
  const result = await searchAllSources(
    { place: "Nice", category: "food", clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => [org({ id: "wrong-db", name: "Shelter", category: "shelter", categories: ["shelter"] })],
      overpass: async () => [org({ id: "wrong-osm", name: "Clothing", category: "clothing", categories: ["clothing"] })],
      verified: async () => ({
        hdx: [org({ id: "wrong-hdx", name: "Clinic", category: "medical", categories: ["medical"] })],
        gdho: [],
        reliefweb: [],
      }),
    }),
  );
  assert.deepEqual(result.organizations, []);
});

test("a place search without a selected category keeps help organizations from every category", async () => {
  let osmCategory: string | null | undefined;
  const result = await searchAllSources(
    { place: "Nice", category: null, clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => [org({ id: "food", name: "Food point" })],
      overpass: async (_location, category) => {
        osmCategory = category;
        return [org({ id: "shelter", name: "Shelter point", category: "shelter", categories: ["shelter"] })];
      },
    }),
  );

  assert.equal(osmCategory, null);
  assert.deepEqual(result.organizations.map((item) => item.name).sort(), ["Food point", "Shelter point"]);
});

test("nearby chat results are sorted by distance across sources", async () => {
  const result = await searchAllSources(
    { place: "Nice", category: null, clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => [org({ id: "catalog-far", name: "Far catalog help", distance: "3 mi" })],
      overpass: async () => [org({ id: "osm-near", name: "Near OSM help", distance: "0.2 mi" })],
    }),
  );
  assert.deepEqual(result.organizations.map((item) => item.name), ["Near OSM help", "Far catalog help"]);
});

test("open_now keeps only records confidently open from their stored hours", async () => {
  const result = await searchAllSources(
    { place: "Nice", category: "food", openNow: true, clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => [
        org({ id: "open", name: "Always Open", hoursRaw: "24/7" }),
        org({ id: "unknown", name: "Unknown Hours", hoursRaw: "" }),
      ],
    }),
  );
  assert.deepEqual(result.organizations.map((item) => item.name), ["Always Open"]);
});

test("one failed source does not mark the whole search unavailable when another source responded", async () => {
  const result = await searchAllSources(
    { place: "Nice", category: "food", clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => [],
      overpass: async () => { throw new Error("Overpass unavailable"); },
    }),
  );

  assert.equal(result.placeStatus, "resolved");
  assert.equal(result.providerFailed, false);
});

test("search is unavailable when every queried source fails", async () => {
  const result = await searchAllSources(
    { place: "Nice", category: "food", clientLocation: null, clientCountry: null },
    deps({
      supabase: async () => { throw new Error("Catalog unavailable"); },
      verified: async () => { throw new Error("Country directory unavailable"); },
      overpass: async () => { throw new Error("Overpass unavailable"); },
    }),
  );

  assert.equal(result.providerFailed, true);
});
