import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_RATE_WINDOW_MS, consumeChatQuota, pruneExpiredChatRateLimitEntries } from "../../lib/chatRateLimit.server";

test("chat rate limiter prunes every IP entry after the sliding window", () => {
  const start = 1_000_000;
  for (let n = 0; n < 20; n += 1) assert.equal(consumeChatQuota("stale-ip-a", start + n), true);
  for (let n = 0; n < 20; n += 1) assert.equal(consumeChatQuota("stale-ip-b", start + n), true);
  assert.equal(pruneExpiredChatRateLimitEntries(start + CHAT_RATE_WINDOW_MS + 20), 2);
});
