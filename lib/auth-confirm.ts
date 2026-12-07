import { SITE, afterAuthPath } from "./site";

// Where the email-confirmation link lands. Supabase appends `?code=` (PKCE) or
// `?token_hash=&type=` here; the route exchanges it for a session. Kept as one
// constant so signUp's emailRedirectTo and the proxy fallback can't drift.
export const CONFIRM_PATH = "/auth/confirm";
export const confirmUrl = (): string => `${SITE.url}${CONFIRM_PATH}`;

/** Only same-site relative paths are allowed as a post-confirm destination. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}

/** Confirmed users land on the dashboard, flagged so `sign_up` fires once. */
export function confirmedPath(next: string | null | undefined): string {
  return safeNext(next) ?? afterAuthPath("sign_up", null);
}

/**
 * Public origin for redirects. Behind the Helm7 proxy `request.url` carries the
 * container's internal host (0.0.0.0:3000), so prefer the forwarded headers.
 */
export function publicOrigin(headers: Headers, fallback: string): string {
  const host = headers.get("x-forwarded-host")?.split(",")[0].trim();
  if (!host) return fallback;
  const proto = headers.get("x-forwarded-proto")?.split(",")[0].trim() || "https";
  return `${proto}://${host}`;
}
