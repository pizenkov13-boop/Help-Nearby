"use client";

import { useLanguage } from "@/lib/i18n/LanguageProvider";

export function TeamHeading() {
  const { t } = useLanguage();
  return <section className="page-head"><h1>{t("navTeam")}</h1><div className="wave"><svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden><path fill="currentColor" d="M0,64L48,69.3C96,75,192,85,288,90.7C384,96,480,96,576,90.7C672,85,768,75,864,69.3C960,64,1056,64,1152,69.3C1248,75,1344,85,1392,90.7L1440,96L1440,120L0,120Z" /></svg></div></section>;
}
