"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { TranslationKey } from "@/lib/i18n/translations";
import { siteConfig } from "@/lib/siteConfig";

const keys: Record<string, TranslationKey> = { "/": "metaHomeTitle", "/about": "metaAboutTitle", "/why-it-matters": "metaWhyTitle", "/privacy": "metaPrivacyTitle" };
export function LocalizedPageTitle() {
  const path = usePathname();
  const { t } = useLanguage();
  useEffect(() => {
    const key = keys[path];
    if (!key) return;
    const title = path === "/" ? siteConfig.name + " - " + t(key) : t(key) + " - " + siteConfig.name;
    const update = () => { if (document.title !== title) document.title = title; };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => observer.disconnect();
  }, [path, t]);
  return null;
}
