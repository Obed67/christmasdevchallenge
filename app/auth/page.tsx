import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";
import { SiteLoader } from "@/components/ui/site-loader";

export const metadata: Metadata = {
  title: "Connexion & Inscription · Christmas Dev Challenge 2026",
  description:
    "Crée ton compte ou connecte-toi pour participer au Christmas Dev Challenge 2026 : inscriptions le 21 décembre, défi du 22 au 23 décembre.",
};

export default function Auth() {
  return (
    <Suspense fallback={<SiteLoader label="Préparation de la connexion…" />}>
      <AuthPage />
    </Suspense>
  );
}
