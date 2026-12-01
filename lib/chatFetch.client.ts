export interface ChatFetchRetryOptions {
  timeoutMs?: number;
  retryDelayMs?: number;
  fetchImpl?: typeof fetch;
  delay?: (ms: number) => Promise<void>;
}

function isTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("name" in error)) return false;
  const name = String(error.name);
  return name === "TimeoutError" || name === "AbortError";
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Retry one transient chat failure (HTTP 5xx or request timeout) once. */
export async function fetchChatWithRetry(
  input: RequestInfo | URL,
  init: Omit<RequestInit, "signal">,
  options: ChatFetchRetryOptions = {},
): Promise<Response> {
  const timeoutMs = options.timeoutMs ?? 55_000;
  const retryDelayMs = options.retryDelayMs ?? 1_000;
  const fetchImpl = options.fetchImpl ?? fetch;
  const delay = options.delay ?? wait;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Response;
    try {
      response = await fetchImpl(input, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (attempt === 0 && isTimeoutError(error)) {
        await delay(retryDelayMs);
        continue;
      }
      throw error;
    }

    if (attempt === 0 && response.status >= 500 && response.status < 600) {
      await delay(retryDelayMs);
      continue;
    }
    return response;
  }

  throw new Error("Chat request retry ended unexpectedly");
}
