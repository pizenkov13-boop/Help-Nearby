import "server-only";

import { resolveSearchIntent } from "@/lib/chatIntent.server";
import {
  classifySensitiveIntent,
  chatProviderUnavailableMessage,
  detectChatCategory,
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

function detectLanguage(text: string): LanguageCode {
  if (/[\u0400-\u04FF]/.test(text)) return "ru";
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh";
  if (/[\u0600-\u06FF]/.test(text)) return "ar";
  return "en";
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
  const lastUserMessage = Array.isArray(payload.messages)
    ? [...payload.messages].reverse().find(
        (message) =>
          message?.role === "user" &&
          typeof message.content === "string" &&
          message.content.trim(),
      )
    : undefined;
  if (!lastUserMessage || typeof lastUserMessage.content !== "string") {
    return response({ error: "Messages are required." }, 400);
  }

  const query = lastUserMessage.content.trim();
  const language = validLanguage(payload.language) ? payload.language : detectLanguage(query);
  if (query.length > MAX_INPUT_CHARS) {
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
  try {
    if (sensitive) {
      try {
        const extracted = await resolveSearchIntent(query);
        intent = { category: "medical", place: extracted.place, openNow: false };
      } catch {
        // Keep the safety response available if the AI provider is unavailable.
        intent = { category: "medical", place: null, openNow: false };
      }
    } else if (!detectChatCategory(query)) {
      intent = { category: null, place: null, openNow: false };
    } else {
      intent = await resolveSearchIntent(query);
    }
  } catch {
    return errorResponse(language, 503, chatProviderUnavailableMessage(language));
  }

  if (!intent.category || !intent.place) {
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
            : result.expandedFromRadiusMeters !== null
              ? "expanded"
              : result.placeStatus === "error" || result.providerFailed
                ? "error"
                : "resolved",
          placeNotResolved: translations[language].placeNotFound,
          searchUnavailable: translations[language].placeSearchFailed,
          noResultsInRadius: translations[language].chatNoResultsInRadius,
          nearestInExpandedRadius: translations[language].chatNearestInExpandedRadius,
          radiusKm: Math.round((result.expandedFromRadiusMeters ?? result.radiusMeters) / 1000),
          expandedRadiusKm: Math.round(result.radiusMeters / 1000),
          place: intent.place,
        },
      }),
    });
  } catch {
    return errorResponse(language, 503, chatProviderUnavailableMessage(language));
  }
}
