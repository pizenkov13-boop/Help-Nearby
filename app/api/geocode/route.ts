import { NextResponse } from "next/server";
import { readJsonBody, toTrimmedString } from "@/lib/apiBody.server";
import { LANGUAGES } from "@/lib/i18n/translations";
import { nominatimSearch, nominatimSearchPlaces } from "@/lib/nominatim.server";
import { withTimeout } from "@/lib/ttlCache";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GEOCODE_TIMEOUT_MS = 6000;
// Include one queued Nominatim request plus Nominatim and Photon provider attempts.
const GEOCODE_TOTAL_TIMEOUT_MS = GEOCODE_TIMEOUT_MS * 2 + 1500;
const GEOCODE_TIMED_OUT = Symbol("geocode timed out");

/**
 * Body: { q, limit?, lang? }. The typed place or address travels in the POST body, never in the
 * URL, so it does not end up in access logs, history or Referer headers. GET is not served (405).
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request);
  const q = toTrimmedString(body.q);

  if (!q) {
    return NextResponse.json(
      { error: "Field q is required." },
      { status: 400 },
    );
  }

  // Place search / autocomplete: "limit" returns { results: [{ name, lat, lng, ... }] }.
  if (body.limit !== undefined && body.limit !== null) {
    const limit = Math.min(Math.max(Math.trunc(Number(body.limit)) || 1, 1), 5);
    const requested = typeof body.lang === "string" ? body.lang : "en";
    const language = LANGUAGES.some((l) => l.code === requested) ? requested : "en";

    try {
      const results = await withTimeout<
        Awaited<ReturnType<typeof nominatimSearchPlaces>> | typeof GEOCODE_TIMED_OUT
      >(
        nominatimSearchPlaces(q, limit, language, GEOCODE_TIMEOUT_MS),
        GEOCODE_TOTAL_TIMEOUT_MS,
        GEOCODE_TIMED_OUT,
      );
      if (results === GEOCODE_TIMED_OUT) {
        return NextResponse.json({ error: "Geocoding timed out." }, { status: 504 });
      }
      if (results === null) {
        return NextResponse.json({ error: "Geocoding unavailable." }, { status: 502 });
      }
      return NextResponse.json({ results });
    } catch {
      console.error("[api/geocode] places request failed");
      return NextResponse.json({ error: "Geocoding failed." }, { status: 502 });
    }
  }

  try {
    const coords = await nominatimSearch(q);

    if (!coords) {
      return NextResponse.json({ error: "Address not found." }, { status: 404 });
    }

    return NextResponse.json(coords);
  } catch {
    console.error("[api/geocode] request failed");
    return NextResponse.json({ error: "Geocoding failed." }, { status: 502 });
  }
}
