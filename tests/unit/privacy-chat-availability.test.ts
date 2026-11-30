import assert from "node:assert/strict";
import test from "node:test";
import { isChatAvailableForRequest } from "../../lib/featureFlags.server";

function privacyRequest(country: string): Request {
  return new Request("http://localhost/privacy", {
    headers: { "x-vercel-ip-country": country },
  });
}

function restoreEnv(name: "FORMS_DISABLED_COUNTRIES" | "CHAT_ENABLED", value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

test("privacy disclosure is disabled for a country listed in FORMS_DISABLED_COUNTRIES", () => {
  const oldCountries = process.env.FORMS_DISABLED_COUNTRIES;
  const oldChat = process.env.CHAT_ENABLED;
  process.env.FORMS_DISABLED_COUNTRIES = "FI,SE";
  process.env.CHAT_ENABLED = "true";
  try {
    assert.equal(isChatAvailableForRequest(privacyRequest("FI")), false);
  } finally {
    restoreEnv("FORMS_DISABLED_COUNTRIES", oldCountries);
    restoreEnv("CHAT_ENABLED", oldChat);
  }
});

test("privacy disclosure is enabled for a country not in FORMS_DISABLED_COUNTRIES", () => {
  const oldCountries = process.env.FORMS_DISABLED_COUNTRIES;
  const oldChat = process.env.CHAT_ENABLED;
  process.env.FORMS_DISABLED_COUNTRIES = "FI,SE";
  process.env.CHAT_ENABLED = "true";
  try {
    assert.equal(isChatAvailableForRequest(privacyRequest("US")), true);
  } finally {
    restoreEnv("FORMS_DISABLED_COUNTRIES", oldCountries);
    restoreEnv("CHAT_ENABLED", oldChat);
  }
});

test("privacy disclosure is disabled when CHAT_ENABLED=false", () => {
  const oldCountries = process.env.FORMS_DISABLED_COUNTRIES;
  const oldChat = process.env.CHAT_ENABLED;
  process.env.FORMS_DISABLED_COUNTRIES = "";
  process.env.CHAT_ENABLED = "false";
  try {
    assert.equal(isChatAvailableForRequest(privacyRequest("US")), false);
  } finally {
    restoreEnv("FORMS_DISABLED_COUNTRIES", oldCountries);
    restoreEnv("CHAT_ENABLED", oldChat);
  }
});
