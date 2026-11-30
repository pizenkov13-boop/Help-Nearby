import { test, expect } from "./fixtures";
import { LANGUAGES, translations } from "@/lib/i18n/translations";
import { preferFullMode } from "./helpers";

let lastChatRequest: {
  language?: string;
  messages?: { role: string; content: string }[];
} | null = null;

test.describe("Chat widget", () => {
  test.beforeEach(async ({ page }) => {
    await preferFullMode(page);

    // The AI endpoint is always mocked: tests never reach the real provider.
    await page.route(/\/api\/chat/, async (route) => {
      lastChatRequest = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message:
            "Here are food organizations near New York:\n• E2E Test Food Bank — 0.5 mi\n• Community Kitchen — volunteer support",
        }),
      });
    });
  });

  test("tells the user that messages go to a third-party AI service without exposing its domain", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "AI Assistant" }).click();

    const notice = page.getByTestId("chat-privacy-notice");
    await expect(notice).toBeVisible();
    await expect(notice).toContainText("third-party AI service");
    await expect(notice).toContainText("Do not enter personal data");
    await expect(notice).not.toContainText("api.aitunnel.ru");
    await expect(notice.getByRole("link", { name: "Details" })).toHaveAttribute("href", "/privacy");
  });

  test("the privacy notice exists in every language and does not expose the provider domain", () => {
    for (const { code } of LANGUAGES) {
      const text = translations[code].chatPrivacyNotice;
      expect(text?.length, code).toBeGreaterThan(20);
      expect(text?.length, code).toBeLessThan(130);
      expect(text, code).not.toContain("api.aitunnel.ru");
      expect(translations[code].chatPrivacyDetails?.length, code).toBeGreaterThan(0);
    }
  });

  test("opens, sends message, receives reply", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "AI Assistant" }).click();

    const panel = page.locator(".fixed.bottom-24");
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/help you find/i)).toBeVisible();

    const input = panel.locator('input[type="text"]');
    await input.fill("food in New York");
    await panel.getByLabel("Send").click();

    await expect(
      panel.locator(".ml-auto").filter({ hasText: "food in New York" }),
    ).toBeVisible();

    await expect(panel.getByText(/typing|Typing/i)).toBeHidden({ timeout: 45_000 });

    const reply = panel
      .locator(".rounded-xl")
      .filter({ hasText: /E2E Test Food Bank|food organizations near New York/i })
      .last();
    await expect(reply).toBeVisible({ timeout: 10_000 });
    expect((await reply.textContent())?.length ?? 0).toBeGreaterThan(20);

    await expect(panel.getByText(/AI can make mistakes/i)).toBeVisible();
    expect(lastChatRequest?.language).toBe("en");
    expect(lastChatRequest?.messages?.at(-1)?.content).toBe("food in New York");
    expect(lastChatRequest?.messages).toHaveLength(1);

    await panel.getByLabel("Close chat").click();
    await expect(panel).toBeHidden();
  });

  test("sends only the latest three user turns, never assistant replies, as search context", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "AI Assistant" }).click();
    await page.getByRole("button", { name: "Got it" }).click();
    const panel = page.locator(".fixed.bottom-24");
    const input = panel.locator('input[type="text"]');

    await input.fill("Where can I sleep in Omsk?");
    await panel.getByLabel("Send").click();
    await expect(panel.locator(".ml-auto").filter({ hasText: "Where can I sleep in Omsk?" })).toBeVisible();
    await expect(panel.getByText(/E2E Test Food Bank/)).toBeVisible();

    await input.fill("well then find");
    await panel.getByLabel("Send").click();
    await expect(panel.locator(".ml-auto").filter({ hasText: "well then find" })).toBeVisible();
    expect(lastChatRequest?.messages?.map((message) => message.content)).toEqual([
      "Where can I sleep in Omsk?",
      "well then find",
    ]);
    expect(lastChatRequest?.messages?.every((message) => message.role === "user")).toBe(true);
  });

  test("shows localized welcome and disclaimer in Russian", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /language/i }).click();
    await page.getByRole("menuitem", { name: "Русский" }).click();
    await page.getByRole("button", { name: "ИИ-помощник" }).click();

    const panel = page.locator(".fixed.bottom-24");
    await expect(panel.getByText(/помощник Help Nearby/i)).toBeVisible();
    await expect(panel.getByText(/ИИ может ошибаться/)).toBeVisible();
  });
});
