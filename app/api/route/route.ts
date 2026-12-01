import { readJsonBody, toNumber } from "@/lib/apiBody.server";
import { routesDisabledForHeaders } from "@/lib/featureFlags.server";
import type { RoutingMode } from "@/lib/routing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isRoutingMode(value: unknown): value is RoutingMode {
  return value === "driving" || value === "walking";
}

/** Body: { fromLat, fromLng, toLat, toLng, mode? } with full precision; never put in the URL. */
export async function POST(request: Request) {
  if (routesDisabledForHeaders(request.headers)) {
    return Response.json({ error: "Walking routes are unavailable." }, { status: 403 });
  }

  const body = await readJsonBody(request);
  const fromLat = toNumber(body.fromLat);
  const fromLng = toNumber(body.fromLng);
  const toLat = toNumber(body.toLat);
  const toLng = toNumber(body.toLng);
  const mode: RoutingMode = isRoutingMode(body.mode) ? body.mode : "walking";

  if (
    !Number.isFinite(fromLat) ||
    !Number.isFinite(fromLng) ||
    !Number.isFinite(toLat) ||
    !Number.isFinite(toLng) ||
    Math.abs(fromLat) > 90 || Math.abs(toLat) > 90 ||
    Math.abs(fromLng) > 180 || Math.abs(toLng) > 180
  ) {
    return Response.json(
      { error: "fromLat, fromLng, toLat, and toLng are required." },
      { status: 400 },
    );
  }

  if (mode !== "walking") {
    return Response.json(
      { error: "Only walking routes are supported." },
      { status: 400 },
    );
  }

  try {
    const { fetchSnappedWalkingRoute } = await import("@/lib/osrmRouting.server");
    const route = await fetchSnappedWalkingRoute(
      fromLat,
      fromLng,
      toLat,
      toLng,
    );
    return Response.json(route);
  } catch (error) {
    console.error("[api/route]", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to fetch route.",
      },
      { status: 502 },
    );
  }
}
