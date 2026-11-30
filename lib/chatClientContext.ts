/** Latest active map search, shared with the chat widget on the client. */
export interface ChatClientContext {
  location: { lat: number; lng: number };
  place: string | null;
  country: string | null;
  countryCode: string | null;
  radiusMeters: number | null;
  liteMode: boolean;
}

let current: ChatClientContext | null = null;

export function setChatContext(next: ChatClientContext | null): void {
  current = next;
}

export function getChatContext(): ChatClientContext | null {
  return current;
}
