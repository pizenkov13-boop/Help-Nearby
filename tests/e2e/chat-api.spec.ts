import { test, expect } from "./fixtures";

test.describe("Chat API with the AI provider disabled", () => {
  test("the public health route does not exist", async ({ request }) => {
    expect([404, 405]).toContain((await request.get("/api/chat/health")).status());
  });

  test("does not use organizations supplied by the client as search results", async ({ request }) => {
    const response = await request.post("/api/chat", {
      data: {
        language: "en",
        messages: [{ role: "user", content: "I need help" }],
        context: {
          organizations: [
            { name: "Invented Client Pantry", category: "food", city: "Moscow", phone: "+70000000000" },
          ],
        },
      },
    });
    expect(response.ok()).toBe(true);
    const body = await response.json();
    expect(body.message).toContain("What kind of help");
    expect(body.message).not.toContain("Invented Client Pantry");
    expect(body.message).not.toContain("+70000000000");
  });

  test("provider failure is reported as unavailable, not as no results", async ({ request }) => {
    const response = await request.post("/api/chat", {
      data: {
        language: "en",
        messages: [{ role: "user", content: "Find food in Paris" }],
      },
    });
    expect(response.status()).toBe(503);
    expect((await response.json()).error).toContain("temporarily");
  });
});
