import { readFileSync } from "node:fs";
import type { Category, LanguageCode } from "../lib/types";

interface EvalCase {
  id: string;
  query: string;
  language: LanguageCode;
  intent: { category: Category | null; place: string | null; openNow: boolean };
  expectedCategory?: Category | null;
  priorUserMessages?: string[];
  placeEvidence?: string;
  kind: "results" | "no-results" | "clarify" | "safety" | "scope" | "place-unresolved" | "search-error" | "expanded" | "expanded-empty";
  fixture?: string;
  contains: string;
  alsoContains?: string;
  notContains?: string;
}

const cases = JSON.parse(
  readFileSync(new URL("../tests/fixtures/chat-eval-cases.json", import.meta.url), "utf8"),
) as EvalCase[];

process.env.CHAT_ENABLED = "true";
process.env.AITUNNEL_API_KEY = "fake-evaluation-key";
process.env.AITUNNEL_BASE_URL = "https://fixture-ai.invalid/v1";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://fixture.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "fake-evaluation-anon-key";
process.env.FORMS_DISABLED_COUNTRIES = "";

let activeCase: EvalCase | undefined;
let aiUnavailable = false;
let aiCallCount = 0;
let lastAiUserMessages: string[] = [];
let lastAiSystemPrompt = "";
let lastGeocodeQueries: string[] = [];
const visitQuestion = "то есть щас я приду и меня могут накормить если открыто ну ведь это помощь значит должны помочь";
const previousFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url.includes("/chat/completions")) {
    aiCallCount += 1;
    const requestBody = JSON.parse(String(init?.body ?? "{}")) as {
      messages?: Array<{ role?: string; content?: string }>;
    };
    lastAiUserMessages = (requestBody.messages ?? [])
      .filter((message) => message.role === "user" && typeof message.content === "string")
      .map((message) => message.content!);
    lastAiSystemPrompt = requestBody.messages?.find((message) => message.role === "system")?.content ?? "";
    if (aiUnavailable) {
      return new Response("provider unavailable", { status: 503 });
    }
    const misreadAfterSearch = activeCase?.id === "model-access-after-houston" && lastAiUserMessages.length > 1;
    const secondOpinion = lastAiSystemPrompt.startsWith("Answer questions about how to receive help");
    const savedTopicFollowUp = activeCase?.id === "model-access-saved-topic";
    const receivedFoodTopic = secondOpinion && lastAiSystemPrompt.includes("last help answer: access (food)");
    const contextualFollowUp = activeCase?.id === "model-access-contextual-followup";
    const topicReachedModel = secondOpinion && lastAiUserMessages.length === 3 &&
      lastAiUserMessages[1] === visitQuestion;
    if (activeCase?.id === "model-access-slow-provider") {
      if (!secondOpinion) throw new DOMException("Timed out", "TimeoutError");
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, 3700);
        init?.signal?.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(init.signal?.reason);
        }, { once: true });
      });
    }
    if (activeCase?.id === "model-access-after-invalid-output" && !secondOpinion) {
      return new Response(JSON.stringify({ choices: [{ message: { content: "Output interrupted" } }] }));
    }
    const content = JSON.stringify({
      ...(activeCase?.intent ?? { category: null, place: null, openNow: false }),
      action: activeCase?.id === "model-guide" ? "guide" : activeCase?.id === "model-ranking" ? "ranking" : null,
      ...(activeCase?.id.startsWith("model-access-") ? { action: "access" } : {}),
      ...(savedTopicFollowUp ? { action: receivedFoodTopic ? "access" : null, category: null, answer: receivedFoodTopic ? activeCase?.contains : null } : {}),
      ...(contextualFollowUp ? { action: topicReachedModel ? "access" : null, answer: topicReachedModel ? activeCase?.contains : null } : {}),
      ...(activeCase?.id === "model-access-outcome" ? { action: "conversation", answer: activeCase.contains } : {}),
      ...(misreadAfterSearch && !secondOpinion ? { action: "search", category: null, place: "Houston" } : {}),
      ...(activeCase?.id === "model-access-after-houston" && secondOpinion ? { answer: activeCase.contains } : {}),
      ...(activeCase?.id === "model-access-unsafe-output" ? { answer: "Call [this number](tel:+70000000000)." } : {}),
      place_evidence: activeCase?.placeEvidence ?? null,
      open_now: activeCase?.intent.openNow ?? false,
    });
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }
  if (url.includes("nominatim.openstreetmap.org/search")) {
    const geocodeQuery = new URL(url).searchParams.get("q") ?? "";
    lastGeocodeQueries.push(geocodeQuery);
    if (activeCase?.id === "food-en-south-butovo-geocode-city-fallback" && geocodeQuery === "South Butovo, Moscow") {
      return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
    }
    if (activeCase?.id === "place-not-resolved") return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
    if (activeCase?.id === "reject-unrelated-geocoder-result" || activeCase?.id === "london-typo-without-ai") {
      return Response.json([{ lat: "41.1", lon: "14.2", name: "Capua", address: { country: "Italy", country_code: "it" } }]);
    }
    return new Response(JSON.stringify([{
      lat: activeCase?.id === "full-source-outage" ? "49.8566" : "48.8566",
      lon: "2.3522",
      name: geocodeQuery.split(",")[0]?.trim(),
      display_name: geocodeQuery,
      type: "city",
      address: { city: "Fixture City" },
    }]), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.includes("nominatim.openstreetmap.org/reverse")) {
    return new Response(JSON.stringify({ address: {} }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }
  if (url.includes("photon.komoot.io/api/")) {
    return new Response(JSON.stringify({ features: [] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.includes("fixture.supabase.co/rest/v1/organizations")) {
    if (activeCase?.id === "full-source-outage") return new Response("unavailable", { status: 503 });
    if (activeCase?.fixture === "london" && new URL(url).searchParams.get("country") === "eq.United Kingdom") {
      return Response.json([{
        id: 9301, slug: "fixture-hospital", name: "St Thomas' Hospital", category: ["medical"],
        city: "London", country: "United Kingdom", lat: 51.51, lng: -0.13,
      }]);
    }
    const item = activeCase?.fixture && activeCase.fixture !== "empty" ? activeCase : undefined;
    if (activeCase?.id === "generic-help-helsinki-does-not-become-medical-only" && url.includes("verified=eq.true")) {
      return new Response("[]", { status: 200, headers: { "content-type": "application/json", "content-range": "0-0/0" } });
    }
    if (!item || (!item.intent.category && !["la-mixed", "helsinki-mixed", "novokuznetsk"].includes(item.fixture ?? ""))) {
      return new Response("[]", { status: 200, headers: { "content-type": "application/json", "content-range": "0-0/0" } });
    }
    if (item?.fixture === "la-mixed" || item?.fixture === "helsinki-mixed") {
      const helsinki = item.fixture === "helsinki-mixed";
      const makeRow = (id: number, name: string, category: string) => ({
        id,
        slug: "evaluation-" + category,
        name,
        category: [category],
        description: "",
        address: "Fixture address",
        city: item.intent.place,
        country: "Fixtureland",
        lat: 48.8566,
        lng: 2.3522,
        phone: "",
        email: "",
        website: "",
        hours: "",
        rating: 0,
        verified: true,
        created_at: null,
      });
      const rows = helsinki
        ? [makeRow(9201, "Elielinaukion röntgen", "medical"), makeRow(9202, "Terveystalo Kamppi", "medical")]
        : [makeRow(9101, "LA Food Fixture", "food"), makeRow(9102, "LA Shelter Fixture", "shelter")];
      return new Response(JSON.stringify(rows), {
        status: 200,
        headers: { "content-type": "application/json", "content-range": "0-1/2" },
      });
    }
    const name =
      item.fixture === "expanded-nearest" ? "Paris Expanded Food Fixture" :
      item.fixture === "food-paris-no-hours" ? "Paris Food Fixture" :
      item.contains.includes("Fixture") || item.contains.includes("тестовая") ? item.contains :
      "Paris Food Fixture";
    const row = {
      id: 9001,
      slug: "evaluation-" + item.intent.category,
      name,
      category: [item.intent.category ?? "medical"],
      description: "",
      address: "Fixture address",
      city: item.intent.place,
      country: "Fixtureland",
      lat: item.fixture === "expanded-nearest" ? 48.95 : 48.8566,
      lng: 2.3522,
      phone: "",
      email: "",
      website: "",
      hours: "",
      rating: 0,
      verified: true,
      created_at: null,
    };
    return new Response(JSON.stringify([row]), {
      status: 200,
      headers: { "content-type": "application/json", "content-range": "0-0/1" },
    });
  }
  if (url.includes("overpass") || url.includes("/api/interpreter")) {
    if (activeCase?.id === "full-source-outage") return new Response("unavailable", { status: 503 });
    return new Response(JSON.stringify({ elements: [] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }
  return previousFetch(input, init);
};

async function main() {
const { handleChatRequest } = await import("../lib/chatRequest.server");
const rows: Array<{ id: string; status: "PASS" | "FAIL"; details: string }> = [];
for (let index = 0; index < cases.length; index += 1) {
  const item = cases[index]!;
  activeCase = item;
  lastGeocodeQueries = [];
  const aiCallsBefore = aiCallCount;
  const expectedAiUserMessages = [...(item.priorUserMessages ?? []), item.query].slice(-3);
  const request = new Request("http://localhost/api/chat", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": "192.0.2." + String(index + 1),
    },
    body: JSON.stringify({
      messages: [
        { role: "assistant", content: "This assistant reply must not be sent to the model." },
        ...(item.priorUserMessages ?? []).map((content) => ({ role: "user", content })),
        { role: "assistant", content: "Another discarded assistant reply." },
        { role: "user", content: item.query },
      ],
      language: item.language,
      context: {
        organizations: [{ name: "Fake Client Org", phone: "+70000000000" }],
      },
    }),
  });
  const response = await handleChatRequest(request);
  const body = await response.json() as { message?: string; error?: string };
  const message = body.message ?? body.error ?? "";
  const kindOkay =
    item.kind === "results" ? Boolean(item.fixture && item.fixture !== "empty" && message.toLowerCase().includes(item.contains.toLowerCase())) :
    item.kind === "no-results" ? /\d+\s*(km|км|公里|كم)/i.test(message) :
    item.kind === "clarify" ? message.toLowerCase().includes(item.contains.toLowerCase()) :
    item.kind === "safety" ? message.toLowerCase().includes(item.contains.toLowerCase()) :
    message.toLowerCase().includes(item.contains.toLowerCase());
  const excludesOkay = !item.notContains || !message.toLowerCase().includes(item.notContains.toLowerCase());
  const extraFixtureOkay = !item.alsoContains || message.toLowerCase().includes(item.alsoContains.toLowerCase());
  const fakeDataOkay = !message.includes("Fake Client Org") && !message.includes("+70000000000");
  const aiContextOkay = aiCallCount === aiCallsBefore + (item.id === "vague-request" ? 2 : 1) &&
    JSON.stringify(lastAiUserMessages) === JSON.stringify(expectedAiUserMessages);
  const geocodeFallbackOkay = item.id !== "food-en-south-butovo-geocode-city-fallback" ||
    (lastGeocodeQueries.includes("South Butovo, Moscow") && lastGeocodeQueries.includes("Moscow"));
  const responseLanguageOkay = item.id !== "english-input-russian-ui" || message.includes("Nearby help in Moscow");
  const statusOkay = response.status === 200;
  const okay = kindOkay && extraFixtureOkay && excludesOkay && fakeDataOkay && aiContextOkay && geocodeFallbackOkay && responseLanguageOkay && statusOkay;
  rows.push({
    id: item.id,
    status: okay ? "PASS" : "FAIL",
    details: okay ? "" : "status=" + response.status + " kind=" + kindOkay + " extraFixture=" + extraFixtureOkay + " excludes=" + excludesOkay + " clientData=" + fakeDataOkay + " aiContext=" + aiContextOkay + " geocodeFallback=" + geocodeFallbackOkay + " responseLanguage=" + responseLanguageOkay + " response=" + message.replace(/\s+/g, " ").slice(0, 120),
  });
}
process.env.FORMS_DISABLED_COUNTRIES = "XX";
const blocked = await handleChatRequest(new Request("http://localhost/api/chat", {
  method: "POST",
  headers: { "x-vercel-ip-country": "XX" },
  body: "not-json",
}));
rows.push({ id: "blocked-country-403", status: blocked.status === 403 ? "PASS" : "FAIL", details: "status=" + blocked.status });
process.env.FORMS_DISABLED_COUNTRIES = "";
process.env.CHAT_ENABLED = "false";
const disabled = await handleChatRequest(new Request("http://localhost/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: "{}",
}));
rows.push({ id: "CHAT_ENABLED-false-404", status: disabled.status === 404 ? "PASS" : "FAIL", details: "status=" + disabled.status });
process.env.CHAT_ENABLED = "true";
aiUnavailable = true;
activeCase = {
  id: "keyword-fallback-ai-unavailable",
  query: "Find food in Paris",
  language: "en",
  intent: { category: "food", place: "Paris", openNow: false },
  kind: "no-results",
  fixture: "empty",
  contains: "No matching organizations",
};
const providerError = await handleChatRequest(new Request("http://localhost/api/chat", {
  method: "POST",
  headers: { "content-type": "application/json", "x-forwarded-for": "192.0.2.251" },
  body: JSON.stringify({
    messages: [{ role: "user", content: "Find food in Paris" }],
    language: "en",
  }),
}));
const providerBody = await providerError.json() as { message?: string; error?: string };
rows.push({
  id: "keyword-fallback-ai-unavailable",
  status: providerError.status === 200 && Boolean(providerBody.message?.includes("40.0 km")) ? "PASS" : "FAIL",
  details: "status=" + providerError.status + " reply=" + (providerBody.message ?? providerBody.error ?? "").slice(0, 80),
});
const { translations } = await import("../lib/i18n/translations");
let savedTopic: unknown;
for (const [index, scenario] of [
  { id: "model-guide", messages: ["Что умеет ваш сервис?"], expected: translations.ru.howItWorksStep1Description },
  { id: "guide-without-ai", messages: ["как работает сайт"], expected: translations.ru.howItWorksStep3Description },
  { id: "nearby-follows-city-without-ai", messages: ["Помощь рядом в Хельсинки", "А что рядом?"], expected: "Elielinaukion röntgen", fixture: "helsinki-mixed" },
  { id: "nearby-without-place-asks-for-city", messages: ["А что рядом?"], expected: "В каком городе" },
  { id: "city-switch-without-ai", messages: ["Какая помощь есть рядом в Хельсинки?", "а в новокузнецке?"], expected: "Novokuznetsk Clinic Fixture", fixture: "novokuznetsk", geocode: "новокузнецке" },
  { id: "city-switch-stale-ai", messages: ["Какая помощь есть рядом в Хельсинки?", "а в новокузнецке?"], expected: "Novokuznetsk Clinic Fixture", fixture: "novokuznetsk", geocode: "новокузнецке" },
  { id: "ranking-without-ai", messages: ["Какая помощь есть рядом в Хельсинки?", "а в новокузнецке?", "это и есть близжайший"], expected: translations.ru.chatRankingExplanation, hasSearchResults: true },
  { id: "model-ranking", messages: ["Найди организации в Берлине", "Более близкого варианта в итоге не было?"], expected: translations.ru.chatRankingExplanation, hasSearchResults: true },
  { id: "model-access-food", messages: [visitQuestion], expected: translations.ru.chatFoodAccess, category: "food" as const },
  { id: "london-typo-without-ai", messages: ["помощь в ландоне"], expected: "Вот помощь рядом с «Лондон»", fixture: "london" },
  { id: "reject-unrelated-geocoder-result", messages: ["помощь в незнакомске"], expected: translations.ru.placeNotFound, geocode: "незнакомске" },
  { id: "model-access-saved-topic", messages: ["думаешь?", "ну крч я пошел?", "ну думаешь лучше идти чем сидеть тут у биг бэна?"], expected: "Имеет смысл идти, когда знаешь, что там сейчас выдают еду. Если карточка указывает телефон, уточни расписание раздачи перед выходом.", useSavedTopic: true },
  { id: "city-search-clears-topic", messages: ["помощь в марселе"], expected: "40.0 км", geocode: "марселе", useSavedTopic: true },
  { id: "model-access-after-houston", messages: [visitQuestion, "пункты помощи в Houston", visitQuestion], expected: "Открытый пункт может выдавать еду в отдельные часы. Уточните перед визитом, есть ли сегодня раздача и можно ли прийти без записи.", category: "food" as const, hasSearchResults: true, retries: true },
  { id: "model-access-after-invalid-output", messages: [visitQuestion], expected: translations.ru.chatFoodAccess, category: "food" as const, retries: true },
  { id: "model-access-food-followup", messages: ["Нашли продуктовую помощь в городе", "Получается, у всех есть право на порцию?"], expected: translations.ru.chatFoodAccess, category: "food" as const },
  { id: "model-access-contextual-followup", messages: ["помощь в барселоне", visitQuestion, "думаешь?"], expected: "Да. Часы работы показывают, когда пункт открыт. Раздача еды может идти по отдельному расписанию.", category: "food" as const, contextualRetry: true },
  { id: "model-access-outcome", messages: ["help in Shanghai", "Can they see me?", "They helped me and called my parents, thank you"], expected: "Glad they could help. Thank you for the update.", language: "en" as const },
    { id: "model-access-general", messages: ["Is the listing enough to know they’ll see me?"], expected: translations.en.chatServiceAccess, language: "en" as const },
  { id: "model-access-slow-provider", messages: [visitQuestion], expected: translations.ru.chatFoodAccess, category: "food" as const, retries: true },
  { id: "guidance-provider-unavailable", messages: ["помощь в марселе", "Если пункт выдачи открыт, меня примут без записи?"], expected: translations.ru.chatAiUnavailable, status: 503 },
  { id: "city-search-provider-unavailable", messages: ["помощь в марселе"], expected: "40.0 км", geocode: "марселе" },
  { id: "model-access-unsafe-output", messages: [visitQuestion], expected: translations.ru.chatFoodAccess, category: "food" as const },
].entries()) {
  aiUnavailable = !scenario.id.startsWith("model-") && scenario.id !== "city-switch-stale-ai";
  lastGeocodeQueries = [];
  const callsBefore = aiCallCount;
  activeCase = {
    id: scenario.id,
    query: scenario.messages.at(-1)!,
    language: scenario.language ?? "ru",
    intent: { category: scenario.category ?? null, place: scenario.id === "city-switch-stale-ai" ? "Хельсинки" : null, openNow: false },
    kind: "results",
    contains: scenario.expected,
    fixture: scenario.fixture,
  };
  const reply = await handleChatRequest(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `198.51.100.${index + 1}` },
    body: JSON.stringify({
      messages: scenario.messages.map((content) => ({ role: "user", content })),
      hasSearchResults: scenario.hasSearchResults,
      topic: scenario.useSavedTopic ? savedTopic : undefined,
      language: scenario.language ?? "ru",
    }),
  }));
  const body = await reply.json() as { message?: string; error?: string; topic?: unknown };
  if (scenario.id === "model-access-food") savedTopic = body.topic;
  const message = body.message ?? body.error;
  rows.push({
    id: scenario.id,
    status: reply.status === (scenario.status ?? 200) && message?.includes(scenario.expected) &&
      !message.includes("+70000000000") &&
      (!scenario.geocode || lastGeocodeQueries.includes(scenario.geocode)) &&
      (scenario.id !== "london-typo-without-ai" || (lastGeocodeQueries.length === 0 && message.includes("St Thomas' Hospital"))) &&
      (scenario.id !== "model-access-saved-topic" || (aiCallCount === callsBefore + 2 && JSON.stringify(lastAiUserMessages) === JSON.stringify(scenario.messages) && JSON.stringify(body.topic) === JSON.stringify(savedTopic))) &&
      (scenario.id !== "city-search-clears-topic" || body.topic === null) &&
      (!scenario.retries || (aiCallCount === callsBefore + 2 && JSON.stringify(lastAiUserMessages) === JSON.stringify(scenario.messages) && lastAiSystemPrompt.startsWith("Answer questions about how to receive help"))) &&
      (!scenario.contextualRetry || (aiCallCount === callsBefore + 2 && JSON.stringify(lastAiUserMessages) === JSON.stringify(scenario.messages))) &&
      (!(scenario.hasSearchResults || scenario.id.startsWith("model-access-")) || lastGeocodeQueries.length === 0) ? "PASS" : "FAIL",
    details: message?.slice(0, 120) ?? `status=${reply.status}`,
  });
}
aiUnavailable = false;
activeCase = undefined;
let rateLimitStatus = 0;
for (let index = 0; index < 21; index += 1) {
  const response = await handleChatRequest(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "192.0.2.252" },
    body: JSON.stringify({ messages: [{ role: "user", content: "I need help" }], language: "en" }),
  }));
  rateLimitStatus = response.status;
}
rows.push({ id: "ip-rate-limit-20-per-10m", status: rateLimitStatus === 429 ? "PASS" : "FAIL", details: "21st status=" + rateLimitStatus });
globalThis.fetch = previousFetch;

console.log("Live API case                Result  Details");
console.log("-".repeat(100));
for (const result of rows) console.log(result.id.padEnd(28) + " " + result.status.padEnd(7) + " " + result.details);
console.log("\n" + rows.filter((item) => item.status === "PASS").length + "/" + rows.length + " passed (local route + stub AI/search providers)");
if (rows.some((item) => item.status === "FAIL")) process.exitCode = 1;
}

void main();
