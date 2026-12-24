import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function HomeHeaderCta({ signedIn }: { signedIn: boolean }) {
  return (
    <Link
      href={signedIn ? "/dashboard" : "/auth"}
      className={cn(
        buttonVariants(),
        "h-9 shrink-0 rounded-pill bg-white px-3.5 text-xs font-semibold whitespace-nowrap text-blue-950 transition-colors hover:bg-sky-100 sm:h-10 sm:px-5 sm:text-sm",
      )}
    >
      {signedIn ? "Tableau de bord" : "S'inscrire"}
      <ArrowUpRight className="hidden size-4 sm:block" aria-hidden />
    </Link>
  );
}

export function HomeHeroCta({ signedIn }: { signedIn: boolean }) {
  const className = cn(
    buttonVariants(),
    "h-12 rounded-pill bg-white px-6 text-base font-semibold text-blue-950 hover:bg-sky-100",
  );

  if (signedIn) {
    return (
      <Link href="/dashboard" className={className}>
        Tableau de bord
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    );
  }

  return (
    <a href="#inscription" className={className}>
      S&apos;inscrire au défi
      <ArrowRight className="size-4" aria-hidden />
    </a>
  );
}
