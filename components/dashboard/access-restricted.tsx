"use client";

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { getRoleLabel } from "@/lib/dashboard/access";
import type { UserRole } from "@/lib/dashboard/types";

export function AccessRestricted({
  currentRole,
  requiredDescription,
}: {
  currentRole: UserRole;
  requiredDescription: string;
}) {
  return (
    <section className="criteria-glass w-full rounded-[1.75rem] p-7 sm:p-10">
      <div className="mb-5 flex size-12 items-center justify-center rounded-2xl border border-sky-200/25 bg-white/10 text-sky-200">
        <Lock className="size-5" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        Accès réservé
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
        Cette section est destinée à : {requiredDescription}. Ton espace actuel
        est ouvert en tant que{" "}
        <span className="font-medium text-white">
          {getRoleLabel(currentRole)}
        </span>
        .
      </p>
      <div className="mt-7">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-sky-100/25 bg-white px-5 py-2.5 text-sm font-medium text-[#050a1a] transition-transform hover:-translate-y-0.5"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>Revenir au tableau de bord</span>
        </Link>
      </div>
    </section>
  );
}
