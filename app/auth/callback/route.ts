import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getSafeNextPath,
  isAuthEmailOtpType,
  withAuthOk,
} from "@/lib/auth/redirect";

function getRedirectBase(request: Request, origin: string) {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocalEnv = process.env.NODE_ENV === "development";
  return !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = getSafeNextPath(searchParams.get("next"));
  const base = getRedirectBase(request, origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(withAuthOk(next), base));
    }

    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("message", error.message);
    return NextResponse.redirect(errorUrl);
  }

  if (tokenHash && isAuthEmailOtpType(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });

    if (!error) {
      const destination =
        type === "invite"
          ? "/auth/reset-password?from=invite"
          : type === "recovery"
            ? "/auth/reset-password"
            : next;
      return NextResponse.redirect(new URL(withAuthOk(destination), base));
    }

    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("message", error.message);
    return NextResponse.redirect(errorUrl);
  }

  const sessionUrl = new URL("/auth/callback/session", origin);
  sessionUrl.searchParams.set("next", next);
  return NextResponse.redirect(sessionUrl);
}
