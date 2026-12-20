"use client";

import { createContext, useContext } from "react";
import { LocalizedPageTitle } from "@/components/providers/LocalizedPageTitle";
import type { LanguageCode } from "@/lib/types";
import { LanguageProvider } from "@/lib/i18n/LanguageProvider";
import { AutoTheme } from "@/components/AutoTheme";
import { FormsAvailabilityProvider } from "@/components/providers/FormsAvailability";

const TeamContext = createContext(false);
export const useTeamEnabled = () => useContext(TeamContext);

export function AppProviders({
  children,
  initialLanguage,
  formsEnabled = true,
  routesEnabled = true,
  sunnyCountry = false,
  teamEnabled = false,
}: {
  children: React.ReactNode;
  initialLanguage?: LanguageCode;
  formsEnabled?: boolean;
  routesEnabled?: boolean;
  sunnyCountry?: boolean;
  teamEnabled?: boolean;
}) {
  return (
    <>
      <AutoTheme sunnyCountry={sunnyCountry} />
      <FormsAvailabilityProvider enabled={formsEnabled} routesEnabled={routesEnabled}>
        <TeamContext.Provider value={teamEnabled}><LanguageProvider initialLanguage={initialLanguage}><LocalizedPageTitle />{children}</LanguageProvider></TeamContext.Provider>
      </FormsAvailabilityProvider>
    </>
  );
}
