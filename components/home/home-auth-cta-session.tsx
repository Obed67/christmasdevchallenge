import { HomeHeaderCta, HomeHeroCta } from "@/components/home/home-auth-cta";
import { getIsSignedIn } from "@/lib/auth/public-session";

export async function HomeHeaderCtaFromSession() {
  return <HomeHeaderCta signedIn={await getIsSignedIn()} />;
}

export async function HomeHeroCtaFromSession() {
  return <HomeHeroCta signedIn={await getIsSignedIn()} />;
}
