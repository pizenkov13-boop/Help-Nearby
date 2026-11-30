import { distanceMiles } from "@/lib/geo";

const USER_AGENT = "HelpNearby/1.0 (help-nearby.app)";
const OSRM_NEAREST = "https://router.project-osrm.org/nearest/v1/walking";

interface OsrmNearestResponse {
  code?: string;
  waypoints?: { location?: [number, number] }[];
}

export interface SnappedPoint {
  lng: number;
  lat: number;
}

/** Snap a point to the nearest walkable road (OSRM walking network). */
export async function snapToNearestWalkingRoad(
  lng: number,
  lat: number,
  strict = false,
): Promise<SnappedPoint | null> {
  const url = `${OSRM_NEAREST}/${lng},${lat}?number=1&radiuses=300`;

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.warn("[osrmSnap] nearest HTTP", response.status);
      return strict ? null : { lng, lat };
    }

    const data = (await response.json()) as OsrmNearestResponse;
    const location = data.waypoints?.[0]?.location;
    const maxDistanceMeters = strict ? 300 : 100;

    if (
      data.code === "Ok" &&
      Array.isArray(location) &&
      location.length >= 2 &&
      Number.isFinite(location[0]) &&
      Number.isFinite(location[1]) &&
      distanceMiles(lat, lng, location[1], location[0]) * 1609.344 <= maxDistanceMeters
    ) {
      return { lng: location[0], lat: location[1] };
    }
  } catch {
    console.warn("[osrmSnap] nearest failed");
  }

  return strict ? null : { lng, lat };
}
