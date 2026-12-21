import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/dashboard";

  if (!next.startsWith("/")) {
    next = "/";
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const forwardedHost = request.headers.get("x-forwarded-host");
      const isLocalEnv = process.env.NODE_ENV === "development";
      const base = !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin;
      const redirectUrl = new URL(next, base);
      redirectUrl.searchParams.set("auth", "ok");

      return NextResponse.redirect(redirectUrl);
    }

    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("message", error.message);
    return NextResponse.redirect(errorUrl);
  }

  const missingCodeUrl = new URL("/auth/auth-code-error", origin);
  missingCodeUrl.searchParams.set("message", "Missing authorization code");
  return NextResponse.redirect(missingCodeUrl);
}
