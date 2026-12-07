import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { confirmFailure, confirmedPath, publicOrigin } from "@/lib/auth-confirm";
import { captureServerError } from "@/lib/observability";

// Landing point for the confirmation email. Exchanges the link's code for a
// session, then sends the user into the app. Failures go to /login with a
// readable reason rather than silently dropping them on the homepage.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams, origin: internalOrigin } = new URL(request.url);
  const origin = publicOrigin(request.headers, internalOrigin);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  // Only signup-style confirmations are accepted. Recovery and magic links
  // would sign a visitor into someone else's session if they opened a crafted URL.
  const rawType = searchParams.get("type");
  const type: EmailOtpType | null = rawType === "signup" || rawType === "email" ? rawType : null;
  const dest = confirmedPath(searchParams.get("next"));

  if (isSupabaseConfigured() && (code || (tokenHash && type))) {
    const supabase = await createServerSupabase();
    const { error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ type: type!, token_hash: tokenHash! });
    if (!error) return NextResponse.redirect(`${origin}${dest}`);
    // PKCE codes only work in the browser that signed up, and a used or
    // expired link is routine: those get a page telling the person what to do
    // next (MODELCHARTER_WEB-8). Anything else is worth knowing about.
    const failure = confirmFailure(error.code);
    if (failure === "signin") return NextResponse.redirect(`${origin}/login?confirm=signin`);
    if (failure === "unexpected") {
      captureServerError(error, { scope: "auth", stage: "confirm", code: error.code ?? null, status: error.status ?? null });
    }
  }
  return NextResponse.redirect(`${origin}/login?confirm=failed`);
}
