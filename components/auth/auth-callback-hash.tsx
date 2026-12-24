"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { SiteLoader } from "@/components/ui/site-loader";
import { createClient } from "@/lib/supabase/client";
import { getSafeNextPath, withAuthOk } from "@/lib/auth/redirect";

export function AuthCallbackHash({ next }: { next?: string }) {
  const router = useRouter();

  useEffect(() => {
    const safeNext = getSafeNextPath(
      next ?? new URLSearchParams(window.location.search).get("next"),
    );
    const hash = window.location.hash.startsWith("#")
      ? window.location.hash.slice(1)
      : window.location.hash;
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");
    const errorDescription = params.get("error_description") || params.get("error");

    async function complete() {
      if (errorDescription) {
        router.replace(`/auth/auth-code-error?message=${encodeURIComponent(errorDescription)}`);
        return;
      }

      if (!accessToken || !refreshToken) {
        router.replace(
          `/auth/auth-code-error?message=${encodeURIComponent("Code d’autorisation manquant.")}`,
        );
        return;
      }

      const supabase = createClient();
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (error) {
        router.replace(`/auth/auth-code-error?message=${encodeURIComponent(error.message)}`);
        return;
      }

      const destination =
        type === "invite" || type === "recovery"
          ? type === "invite"
            ? "/auth/reset-password?from=invite"
            : "/auth/reset-password"
          : safeNext;

      router.replace(withAuthOk(destination));
      router.refresh();
    }

    void complete();
  }, [next, router]);

  return <SiteLoader label="Ouverture de ton invitation…" />;
}
