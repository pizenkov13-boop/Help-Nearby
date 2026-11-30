import { NextResponse } from "next/server";
import { chatDisabledForRequest, isChatEnabledOnServer } from "@/lib/featureFlags.server";
import { siteConfig } from "@/lib/siteConfig";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return NextResponse.json(
    {
      chat: siteConfig.chatEnabled && isChatEnabledOnServer() && !chatDisabledForRequest(request),
      forms: false,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
