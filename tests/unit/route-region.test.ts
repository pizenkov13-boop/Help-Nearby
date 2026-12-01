import assert from "node:assert/strict";
import test from "node:test";
import { POST } from "../../app/api/route/route";

test("walking route API returns 403 before routing for a listed country", async () => {
  const previousCountries = process.env.FORMS_DISABLED_COUNTRIES;
  const previousFetch = globalThis.fetch;
  let fetchCalled = false;
  process.env.FORMS_DISABLED_COUNTRIES = "FI,SE";
  globalThis.fetch = (async () => { fetchCalled = true; throw new Error("must not call routing provider"); }) as typeof fetch;
  try {
    const request = new Request("http://localhost/api/route", {
      method: "POST",
      headers: { "content-type": "application/json", "x-vercel-ip-country": "FI" },
      body: JSON.stringify({ fromLat: 60.1699, fromLng: 24.9384, toLat: 60.2, toLng: 24.9 }),
    });
    const response = await POST(request);
    assert.equal(response.status, 403);
    assert.equal(fetchCalled, false);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousCountries === undefined) delete process.env.FORMS_DISABLED_COUNTRIES;
    else process.env.FORMS_DISABLED_COUNTRIES = previousCountries;
  }
});
