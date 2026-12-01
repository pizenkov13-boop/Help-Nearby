import type { Metadata } from "next";
import { headers } from "next/headers";
import { CopyPrivacyContent } from "@/components/pages/CopyPrivacyContent";
import { PrivacyContent } from "@/components/pages/PrivacyContent";
import { metaTranslator } from "@/lib/i18n/pageMeta";
import { absoluteUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/siteConfig";
import { isChatAvailableForRequest, restrictedDataRegionForHeaders } from "@/lib/featureFlags.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await metaTranslator();
  return {
    title: `${t("metaPrivacyTitle")} — ${siteConfig.name}`,
    description: t("metaPrivacyDesc"),
    alternates: {
      canonical: siteConfig.isCopy ? absoluteUrl("/privacy") : "https://www.help-nearby.org/privacy",
    },
  };
}

export default async function PrivacyPage() {
  const requestHeaders = await headers();
  const request = new Request("http://localhost/privacy", { headers: requestHeaders });
  const chatUnavailable = !isChatAvailableForRequest(request);
  const regionRestricted = restrictedDataRegionForHeaders(requestHeaders);
  return siteConfig.isCopy ? (
    <CopyPrivacyContent />
  ) : (
    <PrivacyContent chatUnavailable={chatUnavailable} regionRestricted={regionRestricted} />
  );
}
