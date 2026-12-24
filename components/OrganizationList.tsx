"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Building2, Info } from "lucide-react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { resultCountLabel } from "@/lib/i18n/resultCount";
import { formatSearchNoResults } from "@/lib/i18n/translations";
import type { Organization } from "@/lib/types";
import { OrganizationCard } from "./OrganizationCard";
import { OrganizationListSkeleton } from "./OrganizationCardSkeleton";

interface OrganizationListProps {
  organizations: Organization[];
  searchQuery?: string;
  /** Shown when the list is empty and no search query is active. */
  emptyMessage?: string;
  /** Optional action rendered under the empty message (e.g. a retry button). */
  emptyAction?: ReactNode;
  selectedId?: string;
  onSelect: (org: Organization) => void;
  onImpactRecorded?: () => void;
  isLoading?: boolean;
}

export function OrganizationList({
  organizations,
  searchQuery = "",
  emptyMessage,
  emptyAction,
  selectedId,
  onSelect,
  onImpactRecorded,
  isLoading = false,
}: OrganizationListProps) {
  const { t, language } = useLanguage();
  const trimmedSearch = searchQuery.trim();
  const hasSearch = trimmedSearch.length > 0;

  const showSkeleton = isLoading && organizations.length === 0;

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-3 md:gap-4">
      {!showSkeleton && (
        <p className="px-3 text-sm text-slate-600 dark:text-gray-400">
          <span className="font-semibold text-slate-900 dark:text-white">{organizations.length}</span>{" "}
          {resultCountLabel(language, organizations.length)}
        </p>
      )}

      {organizations.length > 0 && (
        <p data-testid="results-accuracy-notice" className="mx-3 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm leading-5 text-slate-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-slate-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden="true" />
          <span>{t("resultsAccuracyWarning")} {" "}<Link href="/disclaimer" className="font-medium text-sky-800 underline underline-offset-2 hover:text-sky-950 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-sky-300 dark:hover:text-sky-100">{t("navDisclaimer")}</Link></span>
        </p>
      )}

      {showSkeleton ? (
        <OrganizationListSkeleton count={4} />
      ) : organizations.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-16 text-center dark:border-gray-700 dark:bg-gray-800/30 md:px-6">
          <Building2 className="mb-3 h-12 w-12 text-slate-400 dark:text-gray-600" />
          <p className="break-words text-slate-600 dark:text-gray-400">
            {hasSearch
              ? formatSearchNoResults(language, trimmedSearch)
              : (emptyMessage ?? t("noResults"))}
          </p>
          {emptyAction}
        </div>
      ) : (
        <div className="grid w-full min-w-0 max-w-full gap-3 md:gap-4">
          {organizations.map((org) => (
            <OrganizationCard
              key={org.id}
              org={org}
              selected={selectedId === org.id}
              onSelect={onSelect}
              onImpactRecorded={onImpactRecorded}
            />
          ))}
        </div>
      )}
    </div>
  );
}
