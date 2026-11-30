import { NextResponse } from "next/server";
import { handleChatRequest } from "@/lib/chatRequest.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const response = await handleChatRequest(request);
  const body = await response.json();
  return NextResponse.json(body, {
    status: response.status,
    headers: { "Cache-Control": "no-store" },
  });
}
