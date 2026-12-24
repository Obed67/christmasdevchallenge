"use client";

import type { ReactNode, Ref } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Snow } from "@/components/home/snow";

export function AuthShell({
  lead,
  accent,
  subtitle,
  mobileLead,
  children,
  rootRef,
  titleRef,
}: {
  lead: string;
  accent: string;
  subtitle: string;
  mobileLead?: string;
  children: ReactNode;
  rootRef?: Ref<HTMLDivElement>;
  titleRef?: Ref<HTMLDivElement>;
}) {
  return (
    <div
      ref={rootRef}
      className="landing-winter relative isolate flex min-h-[100svh] flex-col overflow-x-clip text-white"
    >
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="orb orb-a absolute -top-40 left-[10%] size-[40rem] rounded-full bg-blue-500/35" />
        <div className="orb orb-b absolute top-[30%] -right-40 size-[36rem] rounded-full bg-sky-400/25" />
        <div className="orb orb-c absolute bottom-[-15%] left-[-10%] size-[38rem] rounded-full bg-indigo-500/30" />
        <div className="aurora absolute inset-x-[-20%] top-[-10%] h-[60vh]" />
        <div className="grain absolute inset-0" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Snow />
      </div>

      <header className="relative z-20 px-4 pt-4 sm:px-6 sm:pt-5 lg:px-10">
        <div className="mx-auto flex w-full max-w-[84rem] items-center justify-between gap-3">
          <Link
            href="/"
            className="glass inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-pill px-3 py-2 text-xs font-medium whitespace-nowrap text-sky-100/85 transition-colors hover:bg-white/10 hover:text-white min-[400px]:gap-2 min-[400px]:px-3.5 min-[400px]:text-sm sm:px-4"
          >
            <ArrowLeft className="size-4" aria-hidden />
            <span className="hidden min-[380px]:inline">Retour à l&apos;accueil</span>
            <span className="min-[380px]:hidden">Retour</span>
          </Link>

          <Link
            href="/"
            aria-label="christmas_dev_challenge · accueil"
            className="glass-strong flex min-w-0 shrink items-center gap-2 rounded-pill py-1.5 pr-3 pl-1.5 font-mono text-[0.6875rem] tracking-tight whitespace-nowrap text-white transition-opacity hover:opacity-90 min-[400px]:text-xs min-[400px]:tracking-wide sm:gap-2.5 sm:pr-4"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-blue-950 sm:size-7">
              ❄
            </span>
            <span>christmas_dev_challenge</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center px-4 py-8 sm:px-6 sm:py-10 lg:px-10 lg:py-8">
        <div className="mx-auto grid w-full max-w-[84rem] items-center gap-10 lg:grid-cols-12 lg:gap-8">
          <section
            aria-labelledby="auth-title"
            className="hidden lg:col-span-6 lg:flex lg:flex-col lg:items-center lg:justify-center lg:gap-10 lg:pr-6 lg:text-center"
          >
            <div ref={titleRef} data-auth-enter className="max-w-xl">
              <h1 id="auth-title" className="font-sans leading-[0.98] font-black tracking-[-0.06em]">
                <span className="block text-[clamp(3rem,5.6vw,5.75rem)]">{lead}</span>
                <span className="serif-italic mt-1 block text-[clamp(3.4rem,6.6vw,6.75rem)] leading-[1.02] font-normal tracking-[-0.03em] text-sky-100">
                  {accent}
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-sky-100/80 xl:text-lg">
                {subtitle}
              </p>
            </div>
          </section>

          <section className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-[30rem]">
            <div data-auth-enter className="mb-6 text-center lg:hidden">
              <h1 className="font-sans text-[clamp(2.1rem,8vw,3rem)] leading-[1.05] font-black tracking-[-0.05em]">
                {lead}{" "}
                <span className="serif-italic font-normal tracking-[-0.02em] text-sky-100">{accent}</span>
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-sky-100/75 sm:text-base">
                {mobileLead ?? subtitle}
              </p>
            </div>

            <div
              data-auth-enter
              className="criteria-glass relative overflow-hidden rounded-[1.75rem] p-5 min-[380px]:p-6 sm:rounded-[2rem] sm:p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-sky-300/20 blur-3xl"
              />
              <div className="relative">{children}</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
