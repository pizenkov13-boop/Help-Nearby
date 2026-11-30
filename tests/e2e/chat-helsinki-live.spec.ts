import { test, expect } from "./fixtures";
import { preferFullMode } from "./helpers";

test("live Kamppi map and Russian chat share nearby organization IDs", async ({ page, context }) => {
  test.skip(process.env.PLAYWRIGHT_LIVE_CHAT !== "1", "Requires live configured sources");
  test.setTimeout(120_000);

  const kamppi = { latitude: 60.1691, longitude: 24.9325 };
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation(kamppi);
  await preferFullMode(page);
  await page.goto("/");
  await page.getByRole("button", { name: /Find Help Near Me/i }).click();

  const cards = page.locator("article[data-organization-id]");
  await expect(cards.first()).toBeVisible({ timeout: 40_000 });
  await expect(page.getByTestId("loading-nearby")).toBeHidden({ timeout: 45_000 });
  const panel = page.locator(".fixed.bottom-24");
  await page.getByRole("button", { name: "AI Assistant" }).click();

  const query = "помощь рядом в Хельсинки";
  await panel.locator('input[type="text"]').fill(query);
  const chatResponse = page.waitForResponse(
    (response) => response.url().endsWith("/api/chat") && response.request().method() === "POST",
  );
  await panel.getByLabel("Send").click();
  const response = await chatResponse;
  expect(response.ok()).toBeTruthy();
  const mapContext = response.request().postDataJSON().map;
  expect(mapContext.location).toEqual({ lat: kamppi.latitude, lng: kamppi.longitude });
  const body = await response.json() as { organizationIds: string[]; radiusMeters: number; message: string };
  expect(body.radiusMeters).toBe(mapContext.radiusMeters);
  expect(body.organizationIds.length).toBeGreaterThan(0);
  const mapIds = await cards.evaluateAll((elements) =>
    elements.map((element) => element.getAttribute("data-organization-id")),
  );
  for (const id of body.organizationIds) expect(mapIds).toContain(id);
  const nearestMapIds = mapIds.slice(0, body.organizationIds.length);
  for (const name of [/Elielinaukion r[öo]ntgen/i, /Terveystalo Kamppi/i]) {
    const card = cards.filter({ hasText: name });
    if (await card.count()) {
      const id = await card.first().getAttribute("data-organization-id");
      if (nearestMapIds.includes(id)) {
        expect(body.organizationIds).toContain(id);
        await expect(panel.getByText(name).last()).toBeVisible();
      }
    }
  }
  expect(body.message).toContain("Хельсинки");
});
