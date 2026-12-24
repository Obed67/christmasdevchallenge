import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  getSafeNextPath,
  isAuthEmailOtpType,
  withAuthOk,
} from "@/lib/auth/redirect";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = getSafeNextPath(searchParams.get("next"));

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
      return NextResponse.redirect(new URL(withAuthOk(destination), origin));
    }

    const errorUrl = new URL("/auth/auth-code-error", origin);
    errorUrl.searchParams.set("message", error.message);
    return NextResponse.redirect(errorUrl);
  }

  const missingCodeUrl = new URL("/auth/auth-code-error", origin);
  missingCodeUrl.searchParams.set("message", "Lien de confirmation incomplet.");
  return NextResponse.redirect(missingCodeUrl);
}
