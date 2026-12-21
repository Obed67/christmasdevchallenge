import { Suspense } from "react";
import Link from "next/link";
import { AuthCodeErrorToast } from "@/components/auth/auth-code-error-toast";

export default function AuthCodeErrorPage() {
  return (
    <div className="landing-winter relative isolate flex min-h-[100svh] flex-col items-center justify-center px-5 text-center text-white">
      <Suspense fallback={null}>
        <AuthCodeErrorToast />
      </Suspense>
      <h1 className="font-sans text-3xl font-black tracking-[-0.04em]">Connexion impossible</h1>
      <Link
        href="/auth"
        className="mt-8 inline-flex min-h-12 items-center rounded-pill bg-white px-6 text-sm font-semibold text-blue-950"
      >
        Retour à l&apos;authentification
      </Link>
    </div>
  );
}
