import { readFileSync } from "node:fs";
import { detectChatCategory, detectChatLanguage, detectOpenNow, isHelpTopic, renderSafeChatReply } from "../lib/chatReply";
import type { SafeReplyOrganization } from "../lib/chatReply";
import type { Category, LanguageCode } from "../lib/types";

interface EvalCase {
  id: string;
  query: string;
  language: LanguageCode;
  intent: { category: Category | null; place: string | null; openNow: boolean };
  expectedCategory?: Category | null;
  priorUserMessages?: string[];
  kind: "results" | "no-results" | "clarify" | "safety" | "scope" | "place-unresolved" | "search-error" | "expanded" | "expanded-empty";
  fixture?: string;
  contains: string;
  alsoContains?: string;
  notContains?: string;
}

const cases = JSON.parse(
  readFileSync(new URL("../tests/fixtures/chat-eval-cases.json", import.meta.url), "utf8"),
) as EvalCase[];

const fixtureRows: Record<string, SafeReplyOrganization[]> = {
  "food-moscow": [{ name: "Московская тестовая столовая", address: "Fixture address 1", phone: "+70000000001", hours: "10:00-18:00", source: "fixture", countryLevel: false }],
  "shelter-paris": [{ name: "Paris Shelter Fixture", address: "Fixture address 2", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "medical-helsinki": [{ name: "Helsinki Clinic Fixture", address: "Fixture address 3", phone: "+35800000003", hours: "08:00-16:00", source: "fixture", countryLevel: false }],
  "clothing-berlin": [{ name: "Berlin Clothing Fixture", address: "Fixture address 4", phone: "", hours: "09:00-17:00", source: "fixture", countryLevel: false }],
  "volunteer-london": [{ name: "London Volunteer Fixture", address: "Fixture address 5", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-madrid": [{ name: "Madrid Food Fixture", address: "Fixture address 6", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "shelter-lyon": [{ name: "Lyon Shelter Fixture", address: "Fixture address 7", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "medical-berlin": [{ name: "Berlin Medical Fixture", address: "Fixture address 8", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-shanghai": [{ name: "Shanghai Food Fixture", address: "Fixture address 9", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-cairo": [{ name: "Cairo Food Fixture", address: "Fixture address 10", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-paris-no-hours": [{ name: "Paris Food Fixture", address: "Fixture address 11", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-paris": [{ name: "Paris Food Fixture", address: "Fixture address 12", phone: "+33000000012", hours: "10:00-17:00", source: "fixture", countryLevel: false }],
  "expanded-nearest": [{ name: "Paris Expanded Food Fixture", address: "Fixture address 13", phone: "", hours: "", source: "fixture", countryLevel: false, distance: "6.2 mi" }],
  "food-south-butovo": [{ name: "South Butovo Food Fixture", address: "Fixture address 14", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "shelter-omsk": [{ name: "Omsk Shelter Fixture", address: "Fixture address 15", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "food-yakutsk": [{ name: "Yakutsk Food Fixture", address: "Fixture address 16", phone: "", hours: "", source: "fixture", countryLevel: false }],
  "la-mixed": [
    { name: "LA Food Fixture", category: "food", address: "Food address", phone: "", hours: "", source: "fixture", countryLevel: false },
    { name: "LA Shelter Fixture", category: "shelter", address: "Shelter address", phone: "", hours: "", source: "fixture", countryLevel: false },
  ],
  "helsinki-mixed": [
    { name: "Elielinaukion röntgen", category: "medical", address: "Fixture address", phone: "", hours: "", source: "fixture", countryLevel: false },
    { name: "Terveystalo Kamppi", category: "medical", address: "Fixture address", phone: "", hours: "", source: "fixture", countryLevel: false },
  ],
};

function row(item: EvalCase): { id: string; status: "PASS" | "FAIL"; details: string } {
  const organizations = item.fixture ? fixtureRows[item.fixture] ?? [] : [];
  const actualCategory = detectChatCategory([...(item.priorUserMessages ?? []), item.query].join(" "));
  const actualOpenNow = detectOpenNow(item.query);
  const message = renderSafeChatReply({
    query: item.query,
    intent: item.intent,
    organizations,
    language: detectChatLanguage(item.query, item.language),
    searchFailed: item.kind === "search-error",
    outcome: {
      status: item.kind === "place-unresolved" ? "unresolved" : item.kind === "expanded" ? "expanded" : item.kind === "expanded-empty" ? "expanded-empty" : "resolved",
      placeNotResolved: "I couldn't identify that place. Please enter a more precise city or district.",
      searchUnavailable: "Search is temporarily unavailable. Try again in a moment.",
      noResultsInRadius: "I found no organizations within {radius} km of {place}. Our data there may be incomplete. I widened the search to {expandedRadius} km.",
      noResultsAfterExpandedSearch: "No organizations were found within {radius} km or even within {expandedRadius} km of {place}. Our data for this area may be incomplete. Try a nearby larger city or search on the site map.",
      nearestInExpandedRadius: "Nearest option within the expanded radius ({distance}):",
      radiusKm: 8,
      expandedRadiusKm: 15,
      place: item.intent.place ?? "Paris",
    },
  });
  const hasData = organizations.length > 0;
  const kindOkay =
    item.kind === "results" ? hasData :
    item.kind === "place-unresolved" || item.kind === "search-error" || item.kind === "expanded" || item.kind === "expanded-empty" ? message.toLowerCase().includes(item.contains.toLowerCase()) :
    item.kind === "no-results" ? message.toLowerCase().includes(item.language === "ru" ? "не найдено" : "no matching") :
    item.kind === "clarify" ? message.includes(item.language === "ru" ? "Какой вид помощи" : "What kind of help") :
    item.kind === "scope" ? !isHelpTopic(item.query) && message.toLowerCase().includes(item.contains.toLowerCase()) :
    message.includes(item.contains);
  const expectedCategory = Object.hasOwn(item, "expectedCategory") ? item.expectedCategory : item.intent.category;
  const categoryOkay = item.kind !== "results" || actualCategory === expectedCategory;
  const openNowOkay = !actualOpenNow || item.intent.openNow;
  const containsOkay = message.toLowerCase().includes(item.contains.toLowerCase()) &&
    (!item.alsoContains || message.toLowerCase().includes(item.alsoContains.toLowerCase()));
  const notContainsOkay = !item.notContains || !message.toLowerCase().includes(item.notContains.toLowerCase());
  const okay = kindOkay && categoryOkay && openNowOkay && containsOkay && notContainsOkay;
  const details = okay ? "" :
    "kind=" + kindOkay + " category=" + categoryOkay + " open_now=" + openNowOkay +
    " contains=" + containsOkay + " excludes=" + notContainsOkay +
    "; reply=" + message.replace(/\s+/g, " ").slice(0, 120);
  return { id: item.id, status: okay ? "PASS" : "FAIL", details };
}

const rows = cases.map(row);
console.log("Case                         Result  Details");
console.log("-".repeat(100));
for (const result of rows) console.log(result.id.padEnd(28) + " " + result.status.padEnd(7) + " " + result.details);
console.log("\n" + rows.filter((item) => item.status === "PASS").length + "/" + rows.length + " passed");
if (rows.some((item) => item.status === "FAIL")) process.exitCode = 1;
