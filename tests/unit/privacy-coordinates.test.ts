import assert from "node:assert/strict";
import test from "node:test";
import { roundCoordinatesToHundredth } from "../../lib/privacyCoordinates";

test("rounds coordinates to hundredths of a degree", () => {
  assert.deepEqual(roundCoordinatesToHundredth({ lat: 60.16991, lng: 24.93841 }), { lat: 60.17, lng: 24.94 });
  assert.deepEqual(roundCoordinatesToHundredth({ lat: -33.86882, lng: -151.20929 }), { lat: -33.87, lng: -151.21 });
});
