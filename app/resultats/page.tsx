import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicResultsPage } from "@/components/home/public-results-page";
import { HomeHeaderCta } from "@/components/home/home-auth-cta";
import { HomeHeaderCtaFromSession } from "@/components/home/home-auth-cta-session";
import { getPublicResults } from "@/lib/challenge/public-results";

export const metadata: Metadata = {
  title: "Résultats 2026",
  description:
    "Annonce publique du classement du Christmas Dev Challenge 2026.",
};

async function ResultsPageWithData() {
  const { published, ranked } = await getPublicResults();

  return (
    <PublicResultsPage
      published={published}
      ranked={ranked}
      headerCta={
        <Suspense fallback={<HomeHeaderCta signedIn={false} />}>
          <HomeHeaderCtaFromSession />
        </Suspense>
      }
    />
  );
}

export default function ResultsAnnouncementPage() {
  return (
    <Suspense
      fallback={
        <div className="landing-winter flex min-h-screen items-center justify-center text-white">
          <p className="font-[family-name:var(--font-display)] text-2xl italic text-sky-100">
            Ouverture du palmarès…
          </p>
        </div>
      }
    >
      <ResultsPageWithData />
    </Suspense>
  );
}
