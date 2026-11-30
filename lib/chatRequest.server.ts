import "server-only";

import { resolveSearchIntent } from "@/lib/chatIntent.server";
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
  return /\b(?:find it|then find|search for it|look it up|show me|go ahead|continue)\b/i.test(query) ||
    /\u043D\u0443\s+\u0442\u0430\u043A\s+\u043D\u0430\u0439\u0434\u0438|\u0442\u043E\u0433\u0434\u0430\s+\u043D\u0430\u0439\u0434\u0438|\u043D\u0430\u0439\u0434\u0438|\u0438\u0449\u0438|\u0434\u0430\u0432\u0430\u0439/iu.test(query);
}

function fallbackPlace(messages: string[]): string | null {
  for (const message of [...messages].reverse()) {
    const commaParts = message.split(",").map((part) => part.trim()).filter(Boolean);
    if (commaParts.length > 1) {
      const locationParts = commaParts.slice(1).map((part) => part.replace(/[.!?]+$/, "").trim());
      const candidate = (locationParts.length === 2 ? locationParts.reverse() : locationParts).join(", ").trim();
      if (candidate) return candidate;
    }
    const englishPlace = message.match(/\b(?:in|near|around)\s+([^,.!?]+(?:,\s*[^.!?]+)?)\s*[.!?]*$/i);
    const russianPlacePattern = new RegExp(String.raw`(?:^|\s)(?:\u0432|\u043E\u043A\u043E\u043B\u043E|\u0440\u044F\u0434\u043E\u043C\s+\u0441)\s+([^,.!?]+(?:,\s*[^.!?]+)?)\s*[.!?]*$`, "iu");
    const match = englishPlace ?? message.match(russianPlacePattern);
    if (match?.[1]) return match[1].trim();
  }
  return null;
}

function fallbackIntent(userMessages: string[]) {
  const query = userMessages.at(-1) ?? "";
  const context = isFollowUp(query) ? userMessages : [query];
  const searchText = context.join(" ");
  const category = detectChatCategory(searchText);
  return {
    category,
    place: category || isFollowUp(query) || isHelpTopic(query) ? fallbackPlace(context) : null,
    openNow: detectOpenNow(searchText),
  };
}

function isGeneralHelpRequest(text: string): boolean {
  return /\b(?:help|support|assistance|aid)\b|\u043F\u043E\u043C\u043E\u0449\u044C|\u043F\u043E\u043C\u043E\u0433\u0438\u0442\u0435|\u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430/iu.test(text);
}

export async function handleChatRequest(request: Request): Promise<Response> {
  // Refuse blocked regions before reading the body, consuming quota, logging, or contacting the AI.
  if (chatDisabledForRequest(request)) return response({ error: "Not available." }, 403);
  if (!siteConfig.chatEnabled || !isChatEnabledOnServer()) return response({ error: "Not found." }, 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response({ error: "Invalid request body." }, 400);
  }

  const payload = body as { messages?: ChatMessage[]; language?: unknown };
  const userMessages = Array.isArray(payload.messages)
    ? payload.messages
        .filter((message) => message?.role === "user" && typeof message.content === "string")
        .map((message) => message.content.trim())
        .filter(Boolean)
        .slice(-3)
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
  let intent: {
    category: "food" | "shelter" | "medical" | "clothing" | "volunteer" | null;
    place: string | null;
    openNow: boolean;
  };
  if (sensitive) {
    let extracted: Awaited<ReturnType<typeof resolveSearchIntent>> = null;
    try {
      extracted = await resolveSearchIntent(userMessages);
    } catch {
      // The safety response remains available without the AI provider.
    }
    const fallback = fallbackIntent(userMessages);
    intent = {
      category: "medical",
      place: extracted?.place ?? (isFollowUp(query) ? fallback.place : fallbackPlace([query])),
      openNow: false,
    };
  } else {
    let extracted: Awaited<ReturnType<typeof resolveSearchIntent>> = null;
    try {
      // Always ask the constrained extractor first, even when local keywords are unfamiliar.
      extracted = await resolveSearchIntent(userMessages);
    } catch {
      // Local keyword extraction is the fallback if the provider is unavailable.
    }
    const fallback = fallbackIntent(userMessages);
    const broadHelpWithoutCategory = !fallback.category && isGeneralHelpRequest(userMessages.join(" "));
    intent = {
      category: broadHelpWithoutCategory ? null : extracted?.category ?? fallback.category,
      place: extracted?.place ?? fallback.place,
      openNow: extracted?.openNow ?? fallback.openNow,
    };
    // A short greeting or joke must not become a search because of a guessed category.
    if (!isHelpTopic(query) && !isFollowUp(query) && !intent.place) {
      intent = { category: null, place: null, openNow: false };
    }
  }

  if (!intent.place) {
    return response({
      message: renderSafeChatReply({ query, intent, organizations: [], language }),
    });
  }

  try {
    const result = await searchForChat({
      place: intent.place,
      category: intent.category,
      openNow: intent.openNow,
      clientLocation: null,
      clientCountry: null,
    });
    return response({
      message: renderSafeChatReply({
        query,
        intent,
        organizations: result.organizations,
        language,
        searchFailed: Boolean(result.providerFailed && result.organizations.length === 0),
        outcome: {
          status: result.placeStatus === "unresolved"
            ? "unresolved"
            : result.expandedFromRadiusMeters !== null && result.organizations.length > 0
              ? "expanded"
              : result.emptyExpandedFromRadiusMeters !== null
                ? "expanded-empty"
              : result.placeStatus === "error" || result.providerFailed
                ? "error"
                : "resolved",
          placeNotResolved: translations[language].placeNotFound,
          searchUnavailable: translations[language].placeSearchFailed,
          noResultsInRadius: translations[language].chatNoResultsInRadius,
          noResultsAfterExpandedSearch: translations[language].chatNoResultsExpandedEmpty,
          nearestInExpandedRadius: translations[language].chatNearestInExpandedRadius,
          radiusKm: Math.round((result.emptyExpandedFromRadiusMeters ?? result.expandedFromRadiusMeters ?? result.radiusMeters) / 1000),
          expandedRadiusKm: Math.round(result.radiusMeters / 1000),
          place: intent.place,
        },
      }),
    });
  } catch {
    return errorResponse(language, 503, chatProviderUnavailableMessage(language));
  }
}
