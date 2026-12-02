import assert from "node:assert/strict";
import test from "node:test";
import { fetchChatWithRetry } from "../../lib/chatFetch.client";

const response = (status: number) => new Response("{}", { status });

function fakeFetch(handler: () => Promise<Response>): typeof fetch {
  return handler as typeof fetch;
}

test("retries a server error once after one second", async () => {
  let calls = 0;
  const delays: number[] = [];
  const result = await fetchChatWithRetry("/api/chat", { method: "POST" }, {
    fetchImpl: fakeFetch(async () => (++calls === 1 ? response(503) : response(200))),
    delay: async (ms) => { delays.push(ms); },
  });
  assert.equal(result.status, 200);
  assert.equal(calls, 2);
  assert.deepEqual(delays, [1_000]);
});

test("retries a request timeout once", async () => {
  let calls = 0;
  const delays: number[] = [];
  const result = await fetchChatWithRetry("/api/chat", { method: "POST" }, {
    fetchImpl: fakeFetch(async () => {
      calls += 1;
      if (calls === 1) {
        const timeout = new Error("request timed out");
        timeout.name = "TimeoutError";
        throw timeout;
      }
      return response(200);
    }),
    delay: async (ms) => { delays.push(ms); },
  });
  assert.equal(result.status, 200);
  assert.equal(calls, 2);
  assert.deepEqual(delays, [1_000]);
});

test("does not retry client errors", async () => {
  let calls = 0;
  const delays: number[] = [];
  const result = await fetchChatWithRetry("/api/chat", { method: "POST" }, {
    fetchImpl: fakeFetch(async () => { calls += 1; return response(429); }),
    delay: async (ms) => { delays.push(ms); },
  });
  assert.equal(result.status, 429);
  assert.equal(calls, 1);
  assert.deepEqual(delays, []);
});

 test("retry preserves the complete conversation body", async () => {
 const body = JSON.stringify({messages:[{role:"user",content:"help in Prague"},{role:"assistant",content:"Medical facilities found"},{role:"user",content:"Should I go there?"}]});
 const bodies: unknown[] = [];
 await fetchChatWithRetry("/api/chat", {method:"POST",body}, {fetchImpl:(async (_input,init) => {bodies.push(init?.body);return response(bodies.length === 1 ? 503 : 200);}) as typeof fetch,delay:async()=>{}});
 assert.deepEqual(bodies,[body,body]);
 });
