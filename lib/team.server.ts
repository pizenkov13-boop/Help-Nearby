import "server-only";

/** This setting exists only in the original deployment's private environment. */
export function teamMembers(): string[] {
  try {
    const value: unknown = JSON.parse(process.env.TEAM_MEMBERS ?? "null");
    return Array.isArray(value) && value.length > 0 && value.every((name) => typeof name === "string" && name.trim())
      ? value.map((name: string) => name.trim()) : [];
  } catch { return []; }
}

export function teamAvailable(headers: Headers): boolean {
  const host = (headers.get("host") ?? "").toLowerCase();
  return (host === "help-nearby.org" || host === "www.help-nearby.org") && teamMembers().length > 0;
}
