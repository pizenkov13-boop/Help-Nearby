import type { Category } from "./types";
import type { TranslationKey } from "./i18n/translations";

export const CATEGORY_LABEL_KEY: Record<Category, TranslationKey> = {
  food: "categoryFood",
  shelter: "categoryShelter",
  medical: "categoryMedical",
  clothing: "categoryClothing",
  volunteer: "categoryVolunteer",
};

export const CATEGORY_CONFIG: Record<
  Category,
  { color: string; bg: string; ring: string }
> = {
  food: {
    color: "text-amber-800 dark:text-amber-200",
    bg: "bg-amber-500/20",
    ring: "ring-amber-500/40",
  },
  shelter: {
    color: "text-blue-400",
    bg: "bg-blue-500/20",
    ring: "ring-blue-500/40",
  },
  medical: {
    color: "text-red-400",
    bg: "bg-red-500/20",
    ring: "ring-red-500/40",
  },
  clothing: {
    color: "text-purple-400",
    bg: "bg-purple-500/20",
    ring: "ring-purple-500/40",
  },
  volunteer: {
    color: "text-emerald-400",
    bg: "bg-emerald-500/20",
    ring: "ring-emerald-500/40",
  },
};

export const CATEGORIES: Category[] = [
  "food",
  "shelter",
  "medical",
  "clothing",
  "volunteer",
];
