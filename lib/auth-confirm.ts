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

/**
 * What a failed confirmation link means for the person holding it.
 *
 * - "signin": the PKCE code could not become a session here, but Supabase only
 *   issues that code after it has verified the email. The usual cause is a
 *   link opened in a different browser or device from the one that signed up
 *   (no code verifier cookie), or a code that was already used or has expired.
 *   The account is confirmed either way, so the person just needs to log in.
 * - "failed": the link itself did not verify (an expired or used token_hash).
 * - "unexpected": anything else, which is worth reporting.
 *
 * Codes: https://supabase.com/docs/guides/auth/debugging/error-codes
 */
export type ConfirmFailure = "signin" | "failed" | "unexpected";

const CONFIRMED_BUT_NO_SESSION = new Set(["pkce_code_verifier_not_found", "bad_code_verifier", "flow_state_not_found", "flow_state_expired"]);
const LINK_NOT_VERIFIED = new Set(["otp_expired", "otp_disabled", "bad_oauth_state"]);

export function confirmFailure(code: string | null | undefined): ConfirmFailure {
  if (code && CONFIRMED_BUT_NO_SESSION.has(code)) return "signin";
  if (code && LINK_NOT_VERIFIED.has(code)) return "failed";
  return "unexpected";
}
