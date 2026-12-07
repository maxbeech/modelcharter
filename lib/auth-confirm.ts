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

const SITE_ORIGIN = new URL(SITE.url).origin;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Origin used for redirects. Behind the Helm7 proxy `request.url` carries the
 * container's internal host (0.0.0.0:3000), so it is never trusted. Forwarded
 * headers are not trusted either: only the canonical site origin is returned,
 * except for a local dev server, which keeps its own origin.
 */
export function publicOrigin(_headers: Headers, requestOrigin: string): string {
  try {
    if (LOCAL_HOSTS.has(new URL(requestOrigin).hostname)) return requestOrigin;
  } catch {
    // fall through to the canonical origin
  }
  return SITE_ORIGIN;
}
