import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Token exchange for emailed links (password recovery, email confirmation).
 *
 * Supabase's email templates build a link of the shape
 *   {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery
 *   &next={{ .RedirectTo }}
 * and the recovery link a user clicks must be turned into a real session
 * somewhere on our origin — server-side, so the cookies are ours. That
 * somewhere is this route: verifyOtp() POSTs to Supabase Auth and returns a
 * session, which the SSR client writes into the response cookies.
 *
 * (This is a different job from /auth/callback, which handles the OAuth
 * `code` for Google. Both are accepted here so the owner can point either
 * email template at this one route.)
 */
function safeNext(raw: string | null): string {
  // Only same-site relative paths — never an open redirect.
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/";
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (tokenHash && type) {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  } else if (code) {
    // An OAuth-style code arriving here instead of at /auth/callback — the
    // exchange is identical, so honour it rather than bouncing the user.
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // No usable token, or the exchange failed. The user needs to start again;
  // say so on the page they came from rather than failing silently.
  const reason = tokenHash || code ? "link_expired" : "link_invalid";
  return NextResponse.redirect(`${origin}/login?error=${reason}`);
}