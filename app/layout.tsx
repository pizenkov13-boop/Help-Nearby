import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { VercelAnalytics } from "@/components/providers/VercelAnalytics";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { AppProviders } from "@/components/providers/AppProviders";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { fontVariableClasses } from "./fonts";
import { cn } from "@/lib/utils";
import { teamAvailable } from "@/lib/team.server";
import { siteConfig } from "@/lib/siteConfig";
import { metaTranslator } from "@/lib/i18n/pageMeta";
import { formsDisabledForHeaders, sunnyCountryForHeaders } from "@/lib/featureFlags.server";
import {
  languageDirection,
  parseAcceptLanguage,
  resolveLanguage,
} from "@/lib/i18n/detectLanguage";

const SITE_URL = siteConfig.url;
export async function generateMetadata(): Promise<Metadata> {
  const t = await metaTranslator();
  const SITE_TITLE = `${siteConfig.name} — ${t("metaHomeTitle")}`;
  const SITE_DESCRIPTION = t("metaHomeDesc");
  return {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "Help Nearby",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: siteConfig.name,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Help Nearby" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    title: "Help Nearby",
    statusBarStyle: "black-translucent",
  },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets env(safe-area-inset-*) work on notched iPhones.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f1f" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // First visit: the language comes from the browser (Accept-Language), so the first paint is right.
  const requestHeaders = await headers();
  const language = resolveLanguage(parseAcceptLanguage(requestHeaders.get("accept-language")));
  const formsEnabled = !formsDisabledForHeaders(requestHeaders);
  const routesEnabled = formsEnabled;
  const sunnyCountry = sunnyCountryForHeaders(requestHeaders);

  return (
    <html
      lang={language}
      dir={languageDirection(language)}
      data-auto-theme={sunnyCountry ? "light" : undefined}
      suppressHydrationWarning
      className={cn("font-sans", ...fontVariableClasses)}
    >
      <head>
        <script src="/chunk-recovery.js" />
        <script src="/theme-init.js" />
        <script src="/lang-init.js" />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-surface font-sans text-foreground transition-[background-color] duration-300"
      >
        <AppProviders initialLanguage={language} formsEnabled={formsEnabled} routesEnabled={routesEnabled} sunnyCountry={sunnyCountry} teamEnabled={teamAvailable(requestHeaders)}>{children}</AppProviders>
        <VercelAnalytics />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
