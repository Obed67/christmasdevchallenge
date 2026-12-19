import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = {
  title: "Connexion & Inscription · Christmas Dev Challenge 2026",
  description:
    "Crée ton compte ou connecte-toi pour participer au Christmas Dev Challenge 2026 : code ton sapin de Noël du 21 au 23 décembre.",
};

export default function Auth() {
  return (
    <Suspense fallback={null}>
      <AuthPage />
    </Suspense>
  );
}
