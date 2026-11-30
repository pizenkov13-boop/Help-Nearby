import assert from "node:assert/strict";
import test from "node:test";
import { searchAllSources, type ChatSearchDeps, type GeocodedPlace } from "../../lib/chatSearch";
import { isGenuineMedicalOsmElement } from "../../lib/osmMedical";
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
      supabase: async () => [org({ id: "catalog-far", name: "Far catalog help", lat: 43.735, distance: "1 ft" })],
      overpass: async () => [org({ id: "osm-near", name: "Near OSM help", lat: 43.711, distance: "8 mi" })],
    }),
  );
  assert.deepEqual(result.organizations.map((item) => item.name), ["Near OSM help", "Far catalog help"]);
});

test("broad search expands past a cluster of clinics and reserves room for food and shelter", async () => {
  const clinics = Array.from({ length: 6 }, (_, index) => org({
    id: `hospital-${index}`, name: `Hospital ${index}`, category: "medical", categories: ["medical"],
    lat: place.lat + index * 0.001,
  }));
  const hairClinic = org({ name: "The London Skin and Hair Clinic Holborn", category: "medical", categories: ["medical"] });
  const radii: number[] = [];
  const search = { place: "Nice", category: null, clientLocation: null, clientCountry: null };
  const sources = deps({
    supabase: async () => [hairClinic],
    overpass: async (_, __, radius) => {
      radii.push(radius);
      return radius < 15_000 ? clinics : [...clinics,
        org({ id: "food", name: "Food point", lat: place.lat + 0.06 }),
        org({ id: "shelter", name: "Shelter", category: "shelter", categories: ["shelter"], lat: place.lat + 0.07 }),
      ];
    },
  });
  const broad = await searchAllSources(search, sources);
  assert.deepEqual(radii, [5000, 15000]);
  assert.deepEqual(broad.organizations.map(({ id }) => id), ["hospital-0", "hospital-1", "hospital-2", "food", "shelter"]);
  const food = await searchAllSources({ ...search, category: "food" }, sources);
  assert.deepEqual(food.organizations.map(({ id }) => id), ["food"]);
  assert.equal(isGenuineMedicalOsmElement({ amenity: "clinic" }, hairClinic.name), false);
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
  assert.equal(result.incomplete, true);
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

test("a nearby request and a city alias use the map center and selected radius", async () => {
  const center = { lat: 60.1691, lng: 24.9325 };
  const input = {
    category: null, clientLocation: center, clientCountry: "Finland",
    clientCountryCode: "FI", clientPlace: "Kamppi, Helsinki", radiusMeters: 5000,
  };
  const calls: Array<[number, number]> = [];
  const sources = deps({
    geocode: async (query) => query === "Helsinki" ? null : {
      lat: 60.17, lng: 24.95, country: "Finland", countryCode: "FI", isCountry: false,
      names: ["Helsinki", "Хельсинки"],
    },
    overpass: async (location, _, radius) => {
      calls.push([location.lng, radius]);
      return [];
    },
  });

  for (const name of [null, "Helsinki", "Helsinki, Finland", "Хельсинки"]) {
    const result = await searchAllSources({ ...input, place: name }, sources);
    assert.equal(result.radiusMeters, 5000);
    assert.equal(result.providerFailed, false);
  }
  assert.deepEqual(calls, Array.from({ length: 4 }, () => [center.lng, 5000]));
});

test("a standalone category search widens past unrelated nearby results", async () => {
  const radii: number[] = [];
  const result = await searchAllSources(
    { place: "Nice", category: "food", clientLocation: null, clientCountry: null },
    deps({
      overpass: async (_location, _category, radius) => {
        radii.push(radius);
        return [
          ...Array.from({ length: 3 }, (_, index) => org({
            id: `clinic-${index}`, name: `Clinic ${index}`, category: "medical", categories: ["medical"],
          })),
          ...(radius > 5000 ? [org({ id: "food", name: "Food pickup", lat: 43.78 })] : []),
        ];
      },
    }),
  );
  assert.deepEqual(radii, [5000, 15000, 40000]);
  assert.deepEqual(result.organizations.map(({ id }) => id), ["food"]);
});

test("a different named city uses its own center and the map's Lite tier sequence", async () => {
  const radii: number[] = [];
  const result = await searchAllSources({
    place: "Nice", category: null, clientLocation: { lat: 60.1691, lng: 24.9325 },
    clientCountry: "Finland", clientPlace: "Helsinki", radiusMeters: 10000, liteMode: true,
  }, deps({
    overpass: async (location, _, radius) => {
      assert.equal(location.lat, place.lat);
      radii.push(radius);
      return [];
    },
  }));
  assert.deepEqual(radii, [10000, 25000, 50000]);
  assert.equal(result.radiusMeters, 50000);
  assert.deepEqual(result.organizations, []);
});

test("a timeout preserves the catalog result and a repeated search can recover", async () => {
  const input = { place: "Nice", category: null, clientLocation: null, clientCountry: null };
  let attempts = 0;
  const sources = deps({
    supabase: async () => [org({ id: "catalog", name: "Catalog result" })],
    overpass: () => {
      attempts += 1;
      return attempts === 1 ? new Promise(() => {}) : Promise.resolve([
        org({ id: "osm-1", name: "OSM result", lat: 43.711 }),
      ]);
    },
  });
  const first = await searchAllSources(input, sources, { timeoutMs: 15 });
  assert.equal(first.providerFailed, false);
  assert.deepEqual(first.organizations.map(({ id }) => id), ["catalog"]);

  const second = await searchAllSources(input, sources, { timeoutMs: 100 });
  assert.deepEqual(second.organizations.map(({ id }) => id), ["catalog", "osm-1"]);
});
