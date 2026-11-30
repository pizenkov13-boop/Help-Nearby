"use client";

import { useEffect, useState } from "react";
import {
  DETECTED_COUNTRY_EVENT,
  readCachedDetectedCountry,
} from "@/lib/detectedCountry";

import { unitForCountry, type DistanceUnit } from "@/lib/distanceFormatting";
export * from "@/lib/distanceFormatting";

/** "en-GB" -> "GB". Locales without a region say nothing about the country. */
export function unitForLocales(locales: readonly string[]): DistanceUnit | null {
  for (const tag of locales) {
    const region = tag.split(/[-_]/).slice(1).find((part) => /^[A-Za-z]{2}$/.test(part));
    if (region) return unitForCountry(null, region);
  }
  return null;
}

/**
 * Where the person is searching decides first (the place the results are for), then the region of
 * the browser's language; kilometres when neither says anything.
 */
export function detectDistanceUnit(): DistanceUnit {
  const cached = readCachedDetectedCountry();
  const fromCountry = cached ? unitForCountry(cached.country, cached.countryCode) : null;
  if (fromCountry) return fromCountry;
  if (typeof navigator === "undefined") return "km";
  const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
  return unitForLocales(locales) ?? "km";
}

/** One unit for the whole interface: list label, cards, Emergency and the organization page. */
export function useDistanceUnit(): DistanceUnit {
  const [unit, setUnit] = useState<DistanceUnit>("km");
  useEffect(() => {
    const update = () => setUnit(detectDistanceUnit());
    update();
    window.addEventListener(DETECTED_COUNTRY_EVENT, update);
    return () => window.removeEventListener(DETECTED_COUNTRY_EVENT, update);
  }, []);
  return unit;
}
