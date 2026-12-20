import type { LanguageCode } from "@/lib/types";
export function resultCountLabel(language: LanguageCode, count: number): string {
  const form = new Intl.PluralRules(language).select(count);
  const labels: Record<LanguageCode, Partial<Record<Intl.LDMLPluralRule, string>>> = {
    en: { one: "organization found", other: "organizations found" },
    ru: { one: "организация найдена", few: "организации найдены", many: "организаций найдено", other: "организации найдено" },
    es: { one: "organización encontrada", other: "organizaciones encontradas" },
    fr: { one: "organisation trouvée", other: "organisations trouvées" },
    de: { one: "Organisation gefunden", other: "Organisationen gefunden" },
    zh: { other: "个组织" },
    ar: { zero: "منظمات", one: "منظمة", two: "منظمتان", few: "منظمات", many: "منظمة", other: "منظمة" },
  };
  return labels[language][form] ?? labels[language].other!;
}
