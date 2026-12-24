import { Suspense } from "react";
import { HomePage } from "@/components/home/home-page";
import { HomeHeaderCta, HomeHeroCta } from "@/components/home/home-auth-cta";
import {
  HomeHeaderCtaFromSession,
  HomeHeroCtaFromSession,
} from "@/components/home/home-auth-cta-session";
import { DEFAULT_SUBMISSION_DEADLINE } from "@/lib/challenge/constants";
import { DEFAULT_PUBLIC_CRITERIA, getPublicCriteria } from "@/lib/challenge/criteria";
import { getPublicSubmissionDeadline } from "@/lib/challenge/deadline";

async function HomePageWithDeadline() {
  const [challengeEnd, criteria] = await Promise.all([
    getPublicSubmissionDeadline(),
    getPublicCriteria(),
  ]);

  return (
    <HomePage
      challengeEnd={challengeEnd}
      criteria={criteria}
      headerCta={
        <Suspense fallback={<HomeHeaderCta signedIn={false} />}>
          <HomeHeaderCtaFromSession />
        </Suspense>
      }
      heroPrimaryCta={
        <Suspense fallback={<HomeHeroCta signedIn={false} />}>
          <HomeHeroCtaFromSession />
        </Suspense>
      }
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomePage challengeEnd={DEFAULT_SUBMISSION_DEADLINE} criteria={DEFAULT_PUBLIC_CRITERIA} />}>
      <HomePageWithDeadline />
    </Suspense>
  );
}
