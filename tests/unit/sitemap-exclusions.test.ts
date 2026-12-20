import { test } from "node:test";
import assert from "node:assert/strict";

test("sitemap and its count exclude the same unavailable catalog entries", async () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-key";
  const requests: URL[] = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    requests.push(new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url));
    if (init?.method === "HEAD") return new Response(null, { status: 200, headers: { "content-range": "0-0/1" } });
    return new Response(JSON.stringify([{ slug: "valid-org", created_at: null }]), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const { fetchSitemapOrganizations, countSitemapOrganizations } = await import("../../lib/data");
    assert.deepEqual(await fetchSitemapOrganizations(0, 1000), [{ slug: "valid-org", lastModified: null }]);
    assert.equal(await countSitemapOrganizations(), 1);
    assert.equal(requests.length, 2);
    const filters = requests.map(url => url.searchParams.get("slug"));
    assert.equal(filters[0], filters[1]);
    for (const slug of ["nochlezhka-consult-moscow", "nochlezhka-consult-spb", "nochlezhka-laundry-spb", "neravnodush-dush-spb", "pomoshch-vozvrashcheniyu-domoy-spb", "krizisny-center-women-spb", "dezinfektsiya-dush-spb", "zhenskaya-gruppa-rubinshteina-spb", "parikmakherskaya-krupskoy-spb"]) assert.ok(filters[0]?.includes(slug), slug);
  } finally { globalThis.fetch = originalFetch; }
});
