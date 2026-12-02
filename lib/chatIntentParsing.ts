import type { Category } from "@/lib/types";
import { detectOpenNow } from "@/lib/chatReply";

export interface ParsedChatIntent {
  action: "search" | "guide" | "ranking" | "access" | "conversation" | null;
  category: Category | null;
  place: string | null;
  openNow: boolean;
  answer?: string;
}

const validCategories = new Set(["food", "shelter", "medical", "clothing", "volunteer"]);

function normalizedTokens(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function placeWasMentioned(query: string, place: string): boolean {
  const normalizedQuery = query.toLowerCase().normalize("NFC");
  const normalizedPlace = place.toLowerCase().normalize("NFC");
  if (/[\p{Script=Han}]/u.test(normalizedPlace) && normalizedQuery.includes(normalizedPlace)) return true;
  if (` ${normalizedTokens(normalizedQuery).join(" ")} `.includes(
    ` ${normalizedTokens(normalizedPlace).join(" ")} `,
  )) return true;
  const queryTokens = normalizedTokens(query);
  const placeTokens = normalizedTokens(place);
  return placeTokens.length > 0 && placeTokens.every((placeToken) => {
    return queryTokens.some((queryToken) => {
      if (queryToken === placeToken) return true;
      if (Math.min(queryToken.length, placeToken.length) < 4) return false;
      const sameStem =
        queryToken.length > 4 &&
        placeToken.length > 4 &&
        queryToken.slice(0, -1) === placeToken.slice(0, -1);
      return queryToken.startsWith(placeToken) || placeToken.startsWith(queryToken) || sameStem;
    });
  });
}

/** Parse the extractor response and reject any location it did not literally ground in the user text. */
export function parseChatIntent(raw: string, query: string): ParsedChatIntent | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end < start) return null;
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1)) as {
      action?: unknown;
      category?: unknown;
      place?: unknown;
      place_evidence?: unknown;
      open_now?: unknown;
      answer?: unknown;
    };
    const category =
      typeof parsed.category === "string" &&
      validCategories.has(parsed.category.toLowerCase())
        ? (parsed.category.toLowerCase() as Category)
        : null;
    const candidate =
      typeof parsed.place === "string" && parsed.place.trim().length >= 2
        ? parsed.place.trim()
        : null;
    const evidence = typeof parsed.place_evidence === "string" ? parsed.place_evidence.trim() : null;
    const placeIsGrounded = candidate && (
      placeWasMentioned(query, candidate) ||
      Boolean(evidence && evidence.length >= 2 && normalizedTokens(evidence).length > 0 &&
        ` ${normalizedTokens(query).join(" ")} `.includes(` ${normalizedTokens(evidence).join(" ")} `))
    );
    const place = placeIsGrounded && !/^(?:me|us|nearby|меня|нас|мной|нами|рядом|поблизости)$/iu.test(candidate)
      ? candidate : null;
    const action = parsed.action === "search" || parsed.action === "guide" || parsed.action === "ranking" || parsed.action === "access" || parsed.action === "conversation"
      ? parsed.action : null;
    const answer = typeof parsed.answer === "string" ? parsed.answer.trim() : "";
    // Generated explanations have no links, contact details or listing data.
    const usableAnswer = (action === "access" || action === "guide" || action === "conversation") && answer.length > 0 && answer.length <= 700 &&
      !/[<>\[\]\p{N}]|https?:|www\.|mailto:|tel:|\S+@\S+/iu.test(answer);
    return {
      action,
      category,
      place,
      openNow: parsed.open_now === true || detectOpenNow(query),
      ...(usableAnswer ? { answer } : {}),
    };
  } catch {
    return null;
  }
}
