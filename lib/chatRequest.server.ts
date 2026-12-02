import "server-only";

import { formatDistance, unitForCountry } from "@/lib/distanceFormatting";
import type { ChatClientContext } from "@/lib/chatClientContext";
import { answerHelpQuestion, resolveSearchIntent, type ChatTopic } from "@/lib/chatIntent.server";
import { CATEGORIES } from "@/lib/categories";
import {
  classifySensitiveIntent,
  chatProviderUnavailableMessage,
  detectChatCategory,
  detectChatLanguage,
  detectOpenNow,
  isHelpTopic,
  renderSafeChatReply,
} from "@/lib/chatReply";
import { chatDisabledForRequest, isChatEnabledOnServer } from "@/lib/featureFlags.server";
import { consumeChatQuota, getClientIp } from "@/lib/chatRateLimit.server";
import { searchForChat } from "@/lib/chatSearch.server";
import { LANGUAGES, translations } from "@/lib/i18n/translations";
import { siteConfig } from "@/lib/siteConfig";
import type { LanguageCode } from "@/lib/types";

export const MAX_INPUT_CHARS = 1000;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function validLanguage(value: unknown): value is LanguageCode {
  return LANGUAGES.some((language) => language.code === value);
}

function response(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function errorResponse(language: LanguageCode, status: number, message?: string) {
  return response({ error: message ?? translations[language].chatError }, status);
}

function isFollowUp(query: string): boolean {
  if (fallbackPlace([query])) return false;
  if (isNearbyRequest(query)) return true;
  return /^(?:find|search|show)[.!?]?$/i.test(query) || /\b(?:what(?: is|'s) nearby|find it|then find|search for it|look it up|show me|go ahead|continue)\b/i.test(query) ||
    /\u043D\u0443\s+\u0442\u0430\u043A\s+\u0447\u0442\u043E|\u043D\u0443\s+\u0442\u0430\u043A\s+\u043D\u0430\u0439\u0434\u0438|\u0442\u043E\u0433\u0434\u0430\s+\u043D\u0430\u0439\u0434\u0438|\u043D\u0430\u0439\u0434\u0438|\u0438\u0449\u0438|\u0434\u0430\u0432\u0430\u0439/iu.test(query);
}

function asksHowToUseSite(query: string): boolean {
  return /\bhow (?:does (?:the |this )?(?:site|website|app|map|search|filter) work|(?:do i |to )use (?:the |this )?(?:site|website|app|map|search|filters?))\b|как\s+(?:это\s+работает|(?:работает|пользоваться|использовать)\s+(?:этот\s+)?(?:сайт|приложени|карт|поиск|фильтр))/iu.test(query);
}

function fallbackPlace(messages: string[]): string | null {
  for (const message of [...messages].reverse()) {
    const englishPlace = message.match(/\b(?:in|near|around)\s+([^,.!?]+(?:,\s*[^.!?]+)?)\s*[.!?]*$/i);
    const russianPlacePattern = new RegExp(String.raw`(?:^|\s)(?:\u0432|\u043E\u043A\u043E\u043B\u043E|\u0440\u044F\u0434\u043E\u043C\s+\u0441\u043E?)\s+([^,.!?]+(?:,\s*[^.!?]+)?)\s*[.!?]*$`, "iu");
    const match = englishPlace ?? message.match(russianPlacePattern);
    if (match?.[1]) {
      const place = match[1].trim();
      if (!/^(?:me|us|меня|нас|мной|мною|нами|тебя)(?:\s*,.*)?$/iu.test(place)) return place;
      continue;
    }
    const [request, ...locationParts] = message.split(",").map((part) => part.replace(/[.!?]+$/, "").trim());
    if (request && locationParts.length && isHelpTopic(request) && !isNearbyRequest(request) && locationParts.every(Boolean)) {
      return (locationParts.length === 2 ? locationParts.reverse() : locationParts).join(", ");
    }
  }
  return null;
}

function locationFollowUp(query: string): string | null {
  return /^(?:(?:and\s+)?(?:in|near)|(?:а\s+)?(?:в|около))\s+[^.!?]{2,100}[.!?]*$/iu.test(query)
    ? fallbackPlace([query]) : null;
}

function fallbackIntent(query: string, history: string[], followUp: boolean, placeOnly: string | null) {
  const priorSearch = followUp || placeOnly ? history.findLast(isHelpTopic) : undefined;
  const priorPlace = followUp
    ? history.map((message) => isHelpTopic(message) ? fallbackPlace([message]) : locationFollowUp(message)).findLast(Boolean)
    : null;
  const category = detectChatCategory(query) ?? (priorSearch ? detectChatCategory(priorSearch) : null);
  return {
    category,
    place: placeOnly ?? (category || followUp || isHelpTopic(query) ? fallbackPlace([query]) : null)
      ?? priorPlace ?? (priorSearch ? fallbackPlace([priorSearch]) : null),
    openNow: detectOpenNow(query) || Boolean(priorSearch && detectOpenNow(priorSearch)),
  };
}

function isGeneralHelpRequest(text: string): boolean {
  return /\b(?:help|support|assistance|aid|ayuda|aide|hilfe)\b|مساعدة|帮助|援助|\u043F\u043E\u043C\u043E\u0449\u044C|\u043F\u043E\u043C\u043E\u0433\u0438\u0442\u0435|\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430/iu.test(text);
}

function isNearbyRequest(query: string): boolean {
  return /\b(?:nearby|near me|around me|close by)\b|рядом|поблизости|около меня|cerca de mí|près de moi|in meiner nähe|附近|بالقرب مني/iu.test(query);
}

function readMapContext(value: unknown): ChatClientContext | null {
  if (!value || typeof value !== "object") return null;
  const map = value as Partial<ChatClientContext>;
  const location = map.location;
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lng) ||
    Math.abs(location.lat) > 90 || Math.abs(location.lng) > 180) return null;
  const label = (input: unknown) => typeof input === "string" ? input.trim().slice(0, 160) || null : null;
  return {
    location: { lat: location.lat, lng: location.lng },
    place: label(map.place),
    country: label(map.country),
    countryCode: typeof map.countryCode === "string" && /^[a-z]{2}$/i.test(map.countryCode) ? map.countryCode : null,
    radiusMeters: typeof map.radiusMeters === "number" && Number.isFinite(map.radiusMeters) ? map.radiusMeters : null,
    liteMode: map.liteMode === true,
  };
}

export async function handleChatRequest(request: Request): Promise<Response> {
  // Refuse blocked regions before reading the body, consuming quota, logging, or contacting the AI.
  if (chatDisabledForRequest(request)) return response({ error: "Not available." }, 403);
  if (siteConfig.isCopy || !siteConfig.chatEnabled || !isChatEnabledOnServer()) return response({ error: "Not found." }, 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response({ error: "Invalid request body." }, 400);
  }

  if (!body || typeof body !== "object") return response({ error: "Invalid request body." }, 400);
  const payload = body as { messages?: ChatMessage[]; language?: unknown; map?: unknown; hasSearchResults?: unknown; topic?: Partial<ChatTopic> };
  const conversation = Array.isArray(payload.messages) ? payload.messages
    .filter((message) => (message?.role === "user" || message?.role === "assistant") && typeof message.content === "string")
    .slice(-30).map((message) => ({ role: message.role as "user" | "assistant", content: message.content.slice(0, 6000) })) : [];
  const saved = payload.topic;
  const topic: ChatTopic | null = saved?.action === "access" || saved?.action === "guide" ? {
    action: saved.action,
    category: CATEGORIES.find((category) => category === saved.category) ?? null,
  } : null;
  const map = readMapContext(payload.map);
  const userMessages = Array.isArray(payload.messages)
    ? payload.messages
        .filter((message) => message?.role === "user" && typeof message.content === "string")
        .map((message) => message.content.trim())
        .filter(Boolean)
        .slice(-30)
    : [];
  const query = userMessages.at(-1);
  if (!query) {
    return response({ error: "Messages are required." }, 400);
  }

  const language = detectChatLanguage(query, validLanguage(payload.language) ? payload.language : "en");
  if (userMessages.some((message) => message.length > MAX_INPUT_CHARS)) {
    return errorResponse(language, 400, translations[language].chatErrorTooLong);
  }
  if (!consumeChatQuota(getClientIp(request))) {
    return errorResponse(language, 429, translations[language].chatErrorRateLimit);
  }

  const sensitive = classifySensitiveIntent(query);
  const nearby = isNearbyRequest(query);
  const followUp = isFollowUp(query);
  const namedPlace = fallbackPlace([query]);
  let extracted: Awaited<ReturnType<typeof resolveSearchIntent>> = null;
  let aiAvailable = false;
  try {
    extracted = await resolveSearchIntent(userMessages, language, topic, conversation);
    aiAvailable = extracted !== null;
    // Give ambiguous messages a second interpretation before asking for search details.
    if (!sensitive && (!extracted?.action || extracted.action === "search") &&
      !extracted?.placeFromLatestMessage && !namedPlace && !nearby && !followUp &&
      (isHelpTopic(query) || userMessages.length > 1)) {
      // A self-contained question can be checked on its own. An indirect reply needs its topic.
      const guidance = await answerHelpQuestion(userMessages, language, topic, conversation);
      aiAvailable ||= guidance !== null;
      if (guidance?.action === "access" || guidance?.action === "guide" || guidance?.action === "conversation") {
        extracted = { ...guidance, placeFromLatestMessage: false };
      }
    }
  } catch {
    // Search and site guidance can fall back to local interpretation.
  }
  if (!sensitive && extracted?.action === "conversation") {
    if (!extracted.answer) return errorResponse(language, 503, translations[language].chatAiUnavailable);
    return response({ message: extracted.answer, topic });
  }
  if (!sensitive && extracted?.action === "access") {
    const copy = translations[language];
    const category = extracted.category ?? (topic?.action === "access" ? topic.category : null);
    return response({
      message: extracted.answer ?? (category === "food" ? copy.chatFoodAccess : copy.chatServiceAccess),
      topic: { action: "access", category },
    });
  }
  const hasSearchResults = payload.hasSearchResults === true;
  const asksAboutRanking = /^(?:(?:so\s+)?is\s+(?:that|this|it)\b.*\b(?:closest|nearest)\b|(?:а\s+)?это\s+.*бли[зс]?жай)/iu.test(query);
  if (!sensitive && (extracted?.action === "ranking" || asksAboutRanking)) {
    return response({ message: hasSearchResults ? translations[language].chatRankingExplanation : renderSafeChatReply({
      query, intent: { place: null, category: null, openNow: false }, organizations: [], language, searchRequested: true,
    }) });
  }
  if (!sensitive && (extracted?.action === "guide" || asksHowToUseSite(query))) {
    const guide = translations[language];
    return response({
      message: extracted?.action === "guide" && extracted.answer ? extracted.answer
        : [guide.howItWorksStep1Description, guide.howItWorksStep2Description, guide.howItWorksStep3Description].join(" "),
      topic: { action: "guide", category: null },
    });
  }

  const history = userMessages.slice(0, -1);
  const placeOnly = hasSearchResults || history.some(isHelpTopic) ? locationFollowUp(query) : null;
  const fallback = fallbackIntent(query, history, followUp, placeOnly);
  const searchRequested = nearby || followUp || Boolean(placeOnly) || isHelpTopic(query) || extracted?.action === "search";
  let intent: {
    category: "food" | "shelter" | "medical" | "clothing" | "volunteer" | null;
    place: string | null;
    openNow: boolean;
  };
  if (sensitive) {
    intent = {
      category: "medical",
      place: extracted?.place ?? (followUp ? fallback.place : fallbackPlace([query])),
      openNow: false,
    };
  } else {
    const broadHelpWithoutCategory = !detectChatCategory(query) && isGeneralHelpRequest(query);
    const useActivePoint = nearby && map && !namedPlace && !extracted?.placeFromLatestMessage;
    intent = {
      category: broadHelpWithoutCategory ? null : fallback.category ?? extracted?.category ?? null,
      place: useActivePoint ? null : placeOnly && !extracted?.placeFromLatestMessage
        ? placeOnly : extracted?.place ?? fallback.place,
      openNow: fallback.openNow || Boolean(extracted?.openNow),
    };
    // A short greeting or joke must not become a search because of a guessed category.
    if (!searchRequested && !intent.place) {
      intent = { category: null, place: null, openNow: false };
    }
  }

  const activeMap = map && (intent.place || searchRequested || intent.category) ? map : null;
  if (!intent.place && !activeMap) {
    if (!sensitive && !aiAvailable && !intent.category && !nearby && !followUp) {
      return errorResponse(language, 503, translations[language].chatAiUnavailable);
    }
    return response({
      topic: sensitive || searchRequested ? null : topic,
      message: renderSafeChatReply({ query, intent, organizations: [], language, searchRequested: nearby || followUp }),
    });
  }

  try {
    const result = await searchForChat({
      place: intent.place,
      category: intent.category,
      openNow: intent.openNow,
      clientLocation: activeMap?.location ?? null,
      clientCountry: activeMap?.country ?? null,
      clientCountryCode: activeMap?.countryCode,
      clientPlace: activeMap?.place,
      radiusMeters: activeMap?.radiusMeters,
      liteMode: map?.liteMode,
    }, namedPlace);
    const requestedPlace = intent.place ?? activeMap?.place ?? translations[language].currentLocationLabel;
    const resolvedName = !requestedPlace.includes(",") && result.place?.names?.find((name) =>
      !name.includes(",") && /\p{Script=Cyrillic}/u.test(name) === /\p{Script=Cyrillic}/u.test(namedPlace ?? requestedPlace));
    const place = resolvedName || requestedPlace;
    const unit = unitForCountry(result.country, result.countryCode) ?? "km";
    return response({
      topic: null,
      organizationIds: result.organizations.map((org) => org.id),
      radiusMeters: result.placeStatus === "resolved" && !result.place?.isCountry ? result.radiusMeters : null,
      message: renderSafeChatReply({
        query,
        intent: { ...intent, place },
        organizations: result.organizations.map((org) => ({
          ...org, distance: formatDistance(org.distance, unit, language),
        })),
        language,
        searchFailed: Boolean(result.providerFailed && result.organizations.length === 0),
        outcome: {
          status: result.placeStatus === "unresolved" ? "unresolved" : "resolved",
          placeNotResolved: translations[language].placeNotFound,
          searchUnavailable: translations[language].placeSearchFailed,
          noResultsInRadius: translations[language].chatNoResultsInRadius,
          incomplete: result.incomplete ? translations[language].chatSearchIncomplete : undefined,
          checkedRadius: result.place?.isCountry ? "" : formatDistance(`${result.radiusMeters / 1609.344} mi`, unit, language),
        },
      }),
    });
  } catch {
    console.error("[chat] nearby search failed unexpectedly");
    return errorResponse(language, 503, chatProviderUnavailableMessage(language));
  }
}
