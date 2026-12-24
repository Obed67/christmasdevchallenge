"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

const FIELD_CLASS =
  "h-11 w-full rounded-xl border-white/15 bg-white/[0.05] px-3.5 text-base text-white transition-colors placeholder:text-sky-100/35 focus-visible:border-sky-200/60 focus-visible:ring-sky-200/20 aria-invalid:border-rose-300/70 aria-invalid:ring-rose-300/20 sm:h-12 md:text-[0.9375rem] dark:bg-white/[0.05]";

export function ResetPasswordForm({ fromInvite = false }: { fromInvite?: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      toastError("Ton mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setPending(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        toastError(getErrorMessage(updateError));
        return;
      }
      toastSuccess(fromInvite ? "Compte jury prêt." : "Mot de passe mis à jour.");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      toastError(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      lead={fromInvite ? "Entre dans" : "Choisis un"}
      accent={fromInvite ? "le jury." : "nouveau mot de passe."}
      subtitle={
        fromInvite
          ? "Choisis un mot de passe d'au moins 8 caractères pour ouvrir ton espace d'évaluation."
          : "Choisis un mot de passe d'au moins 8 caractères pour retrouver ton espace."
      }
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="reset-password" className="text-sm font-medium text-sky-100/90">
            Mot de passe
          </Label>
          <div className="relative">
            <Input
              id="reset-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={cn(FIELD_CLASS, "pr-12")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-1.5 my-auto flex size-9 items-center justify-center rounded-lg text-sky-100/60 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-3 focus-visible:ring-sky-200/40"
            >
              {showPassword ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
            </button>
          </div>
          <p className="text-xs text-sky-100/50">8 caractères minimum</p>
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="mt-1 min-h-12 w-full rounded-pill bg-white px-6 text-[0.9375rem] font-semibold text-blue-950 shadow-[0_14px_40px_-16px_rgb(224_242_254/0.9)] transition-colors hover:bg-sky-100"
        >
          {pending ? "Patiente…" : fromInvite ? "Entrer dans l'espace jury" : "Enregistrer"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-sky-100/70">
        <Link
          href="/auth?mode=connexion"
          className="rounded-sm font-semibold text-white underline decoration-sky-200/40 underline-offset-4 transition-colors outline-none hover:decoration-sky-100 focus-visible:ring-3 focus-visible:ring-sky-200/40"
        >
          Retour à la connexion
        </Link>
      </p>
    </AuthShell>
  );
}
