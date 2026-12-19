"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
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
        toastError("Impossible de mettre à jour le mot de passe. Rouvre le lien reçu par email.");
        return;
      }
      toastSuccess("Mot de passe mis à jour.");
      router.push("/");
      router.refresh();
    } catch {
      toastError("L'authentification n'est pas encore configurée. Ajoute les clés Supabase dans .env.local.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="landing-winter relative isolate flex min-h-[100svh] items-center justify-center px-5 text-white">
      <form
        onSubmit={handleSubmit}
        className="criteria-glass w-full max-w-md rounded-[1.75rem] p-6 sm:p-8"
      >
        <h1 className="font-sans text-3xl font-black tracking-[-0.04em]">Nouveau mot de passe</h1>
        <p className="mt-3 text-sm leading-relaxed text-sky-100/75">Choisis un mot de passe d&apos;au moins 8 caractères.</p>

        <div className="mt-6 flex flex-col gap-2">
          <Label htmlFor="reset-password" className="text-sm font-medium text-sky-100/90">
            Mot de passe
          </Label>
          <Input
            id="reset-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-11 w-full rounded-xl border-white/15 bg-white/[0.05] px-3.5 text-base text-white"
          />
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="mt-6 min-h-12 w-full rounded-pill bg-white px-6 text-sm font-semibold text-blue-950 hover:bg-sky-100"
        >
          {pending ? "Patiente…" : "Enregistrer"}
        </Button>

        <p className="mt-5 text-center text-sm text-sky-100/70">
          <Link href="/auth?mode=connexion" className="underline underline-offset-4 hover:text-white">
            Retour à la connexion
          </Link>
        </p>
      </form>
    </div>
  );
}
