import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SiteLoader } from "@/components/ui/site-loader";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

async function ResetPasswordGate({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const fromInvite = params.from === "invite";

  if (!hasSupabaseEnv()) {
    return <ResetPasswordInvalid fromInvite={fromInvite} />;
  }

  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <ResetPasswordInvalid fromInvite={fromInvite} />;
  }

  return <ResetPasswordForm fromInvite={fromInvite} />;
}

function ResetPasswordInvalid({ fromInvite }: { fromInvite: boolean }) {
  return (
    <AuthShell
      lead="Lien"
      accent="expiré."
      subtitle={
        fromInvite
          ? "Cette invitation n'est plus valide. Demande à un administrateur de renvoyer l'e-mail."
          : "Ce lien de réinitialisation n'est plus valide. Demande un nouveau lien depuis la page de connexion."
      }
    >
      <Link
        href="/auth?mode=connexion"
        className="inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-white px-6 text-[0.9375rem] font-semibold text-blue-950 shadow-[0_14px_40px_-16px_rgb(224_242_254/0.9)] transition-colors hover:bg-sky-100"
      >
        Retour à la connexion
      </Link>
    </AuthShell>
  );
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<SiteLoader label="Vérification du lien…" />}>
      <ResetPasswordGate searchParams={searchParams} />
    </Suspense>
  );
}
