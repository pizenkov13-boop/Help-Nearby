import { NextResponse } from "next/server";
import { handleChatRequest } from "@/lib/chatRequest.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const chatResponse = await handleChatRequest(request);
    const body = await chatResponse.json();
    return NextResponse.json(body, {
      status: chatResponse.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    // Keep unexpected handler failures in the same JSON contract as normal chat responses.
    console.error("[chat] unhandled request failure");
    return NextResponse.json({}, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
