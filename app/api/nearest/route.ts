import { NextResponse } from "next/server";
import { readJsonBody, toNumber } from "@/lib/apiBody.server";
import { snapToNearestWalkingRoad } from "@/lib/osrmSnap";
import { routesDisabledForHeaders } from "@/lib/featureFlags.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Body: { lat, lng }. */
export async function POST(request: Request) {
  if (routesDisabledForHeaders(request.headers)) {
    return NextResponse.json({ error: "Walking routes are unavailable." }, { status: 403 });
  }

  const body = await readJsonBody(request);
  const lat = toNumber(body.lat);
  const lng = toNumber(body.lng);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "lat and lng are required." },
      { status: 400 },
    );
  }

  try {
    const snapped = await snapToNearestWalkingRoad(lng, lat);
    if (!snapped) return NextResponse.json({ lat, lng });
    return NextResponse.json({ lat: snapped.lat, lng: snapped.lng });
  } catch {
    console.error("[api/nearest] nearest lookup failed");
    return NextResponse.json({ lat, lng });
  }
}
