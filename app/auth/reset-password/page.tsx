import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SiteLoader } from "@/components/ui/site-loader";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

async function ResetPasswordGate() {
  if (!hasSupabaseEnv()) {
    return <ResetPasswordInvalid />;
  }

  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <ResetPasswordInvalid />;
  }

  return <ResetPasswordForm />;
}

function ResetPasswordInvalid() {
  return (
    <div className="landing-winter relative isolate flex min-h-[100svh] items-center justify-center px-5 text-white">
      <div className="criteria-glass w-full max-w-md rounded-[1.75rem] p-6 text-center sm:p-8">
        <h1 className="font-sans text-3xl font-black tracking-[-0.04em]">Lien expiré ou invalide</h1>
        <p className="mt-3 text-sm leading-relaxed text-sky-100/75">
          Ce lien de réinitialisation n&apos;est plus valide. Demande un nouveau lien depuis la
          page de connexion.
        </p>
        <Link
          href="/auth?mode=connexion"
          className="mt-8 inline-flex min-h-12 items-center rounded-pill bg-white px-6 text-sm font-semibold text-blue-950 hover:bg-sky-100"
        >
          Retour à la connexion
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<SiteLoader label="Vérification du lien…" />}>
      <ResetPasswordGate />
    </Suspense>
  );
}
