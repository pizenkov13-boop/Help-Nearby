import test from "node:test";
import assert from "node:assert/strict";
import { distanceMiles, formatDistanceMiles } from "../lib/geo";
import { isPlausibleCoordinate } from "../lib/organizationCoordinates";
import { hasValidMapCoordinates } from "../lib/mapCoordinates";
import { fetchSnappedWalkingRoute } from "../lib/osrmRouting.server";
import { snapToNearestWalkingRoad } from "../lib/osrmSnap";

function nearestAtRequest(input: RequestInfo | URL) {
  const point = new URL(String(input)).pathname.split("/").at(-1)!.split(",").map(Number);
  return new Response(JSON.stringify({ code: "Ok", waypoints: [{ location: point }] }), { status: 200 });
}

test("distance in kilometres is rounded only after conversion", () => {
  const miles = distanceMiles(0, 0, 0, 0.00674);
  assert.ok(Math.abs(miles * 1.609344 - 0.75) < 0.01);
  const displayedMiles = Number.parseFloat(formatDistanceMiles(0, 0, 0, 0.00674));
  assert.ok(Math.abs(displayedMiles * 1.609344 - 0.75) < 0.01);
  assert.equal(isPlausibleCoordinate(0, 30), true);
  assert.equal(hasValidMapCoordinates({ lat: 51, lng: 0 } as any), true);
});

test("route falls back after walking provider network error and marks demo route approximate", async () => {
  const original = globalThis.fetch;
  let usedFallback = false;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("/nearest/")) return nearestAtRequest(input);
    if (url.includes("routing.openstreetmap.de")) throw new Error("offline");
    usedFallback = true;
    return new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 1400, duration: 100, geometry: { coordinates: [[30, 50], [30.01, 50]] } }] }), { status: 200 });
  };
  try {
    const route = await fetchSnappedWalkingRoute(50, 30, 50, 30.01);
    assert.equal(usedFallback, true);
    assert.equal(route.distanceKm, 1.4);
    assert.equal(route.durationMinutes, 17);
    assert.equal(route.approximate, true);
    assert.deepEqual(route.coordinates, [[50, 30], [50, 30.01]]);
  } finally { globalThis.fetch = original; }
});

test("road snapping returns null when no walkable road is found", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ code: "NoSegment" }), { status: 200 });
  try { assert.equal(await snapToNearestWalkingRoad(30, 50, true), null); }
  finally { globalThis.fetch = original; }
});

test("keeps endpoint connectors separate and includes them in distance and time", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (input) => {
    if (String(input).includes("/nearest/")) return nearestAtRequest(input);
    return new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 1000, duration: 600, geometry: { coordinates: [[30.001, 50], [30.009, 50]] } }] }), { status: 200 });
  };
  try {
    const route = await fetchSnappedWalkingRoute(50, 30, 50, 30.01);
    assert.ok(route.distanceKm > 1.1 && route.distanceKm < 1.2);
    assert.equal(route.durationMinutes, 12);
    assert.deepEqual(route.coordinates, [[50, 30.001], [50, 30.009]]);
    assert.deepEqual(route.startConnector, [[50, 30], [50, 30.001]]);
    assert.deepEqual(route.endConnector, [[50, 30.009], [50, 30.01]]);
  } finally { globalThis.fetch = original; }
});

test("fails instead of drawing a start connector longer than 200 metres", async () => {
  const original = globalThis.fetch;
  let routeRequested = false;
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.includes("/nearest/")) {
      const point = new URL(url).pathname.split("/").at(-1)!.split(",").map(Number);
      if (point[0] === 30) point[0] += 0.003;
      return new Response(JSON.stringify({ code: "Ok", waypoints: [{ location: point }] }), { status: 200 });
    }
    routeRequested = true;
    return new Response(JSON.stringify({ code: "Ok", routes: [{ distance: 1000, duration: 600, geometry: { coordinates: [[30.003, 50], [30.01, 50]] } }] }), { status: 200 });
  };
  try {
    await assert.rejects(fetchSnappedWalkingRoute(50, 30, 50, 30.01), /too far/);
    assert.equal(routeRequested, false);
  } finally { globalThis.fetch = original; }
});
