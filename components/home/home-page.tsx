"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Countdown } from "@/components/home/countdown";
import { GlassTree } from "@/components/home/glass-tree";
import { Snow } from "@/components/home/snow";
import { FaqAccordion, type FaqItem } from "@/components/home/faq-accordion";
import { StoryScroll } from "@/components/home/story-scroll";
import { HomeHeaderCta, HomeHeroCta } from "@/components/home/home-auth-cta";
import { cn } from "@/lib/utils";
import {
  DEFAULT_SUBMISSION_DEADLINE,
  formatChallengeEndLabel,
} from "@/lib/challenge/constants";
import { DEFAULT_PUBLIC_CRITERIA } from "@/lib/challenge/criteria-data";
import type { CriterionRecord } from "@/lib/dashboard/types";

const ticker = [
  "Un sapin de Noël",
  "Technologie libre",
  "Chacun de son côté",
  "Inscriptions le 21",
  "Défi du 22 au 24 décembre",
  "Code public sur GitHub",
  "Seul le rendu compte",
];

const rules = [
  {
    index: "01",
    word: "Libre",
    text: "Technologie et langage libres : React, Vue, HTML/CSS, Three.js…",
  },
  {
    index: "02",
    word: "En ligne",
    text: "Tu participes d'où tu veux, depuis ton ordinateur.",
  },
  {
    index: "03",
    word: "Solo",
    text: "Un défi tranquille et fun : chacun code de son côté, à son rythme.",
  },
  {
    index: "04",
    word: "Public",
    text: "Ton code est publié dans un dépôt GitHub public, consultable par tous.",
  },
];

const dates = [
  {
    step: "01",
    day: "22",
    weekday: "Mardi",
    title: "Le challenge commence",
    text: "À 00h00, tu commences ta plateforme pour présenter ton sapin de Noël.",
    highlight: false,
    cx: 24,
    cy: 42,
  },
  {
    step: "02",
    day: "23",
    weekday: "Mercredi",
    title: "Le challenge continue",
    text: "Tu poursuis ta plateforme pour présenter ton sapin de Noël.",
    highlight: false,
    cx: 132,
    cy: 16,
  },
  {
    step: "03",
    day: "24",
    weekday: "Jeudi",
    title: "Dernier jour du challenge",
    text: "Jusqu'à 23h59, tu déposes le lien de ton sapin et le lien de ton dépôt GitHub public.",
    highlight: false,
    cx: 248,
    cy: 46,
  },
  {
    step: "04",
    day: "25",
    weekday: "Vendredi",
    title: "Résultats",
    text: "Les résultats sont annoncés le jour de Noël.",
    highlight: true,
    cx: 356,
    cy: 18,
  },
];


const footerParticles = [
  { left: "8%", top: "24%", delay: "0s", size: "size-1.5" },
  { left: "22%", top: "68%", delay: "1.4s", size: "size-1" },
  { left: "41%", top: "30%", delay: "2.3s", size: "size-1.5" },
  { left: "63%", top: "62%", delay: "0.8s", size: "size-1" },
  { left: "78%", top: "26%", delay: "1.9s", size: "size-1.5" },
  { left: "91%", top: "58%", delay: "2.8s", size: "size-1" },
];

const nav = [
  ["#defi", "Le défi"],
  ["#dates", "Les dates"],
  ["#resultats", "Le jury"],
  ["/resultats", "Résultats"],
  ["#faq", "FAQ"],
] as const;

const showPublicResults = process.env.NODE_ENV === "development";

function SnowGlobe({ idPrefix, className }: { idPrefix: string; className?: string }) {
  const arc = idPrefix + "-arc";
  return (
    <div className={cn("globe relative", className)}>
      <svg viewBox="0 0 400 400" aria-hidden className="orbit-spin pointer-events-none absolute -inset-[12%] h-[124%] w-[124%]">
        <defs>
          <path id={arc} d="M200,200 m-176,0 a176,176 0 1,1 352,0 a176,176 0 1,1 -352,0" />
        </defs>
        <text className="fill-sky-100/80 font-mono text-[13px] tracking-[0.28em] uppercase">
          <textPath href={"#" + arc}>christmas_dev_challenge · édition 2026 · bénin · code ton sapin ·&nbsp;</textPath>
        </text>
      </svg>

      <div className="globe-sphere relative aspect-square overflow-hidden rounded-full">
        <div className="absolute inset-x-[12%] top-[9%] bottom-[12%] flex items-center justify-center">
          <div className="float-slow flex h-full w-full items-center justify-center">
            <GlassTree idPrefix={idPrefix} className="mx-auto h-full w-auto" />
          </div>
        </div>
        <div aria-hidden className="globe-shine pointer-events-none absolute inset-0 rounded-full" />
      </div>

      <div aria-hidden className="globe-foot relative mx-auto -mt-[3%] h-[9%] w-[52%] rounded-b-[40%] rounded-t-[18%]" />
    </div>
  );
}


const faqItems: readonly FaqItem[] = [
  {
    question: "Qui peut participer et est-ce gratuit ?",
    answer:
      "Le challenge est 100 % gratuit, entièrement en ligne et ouvert à tous les développeurs du Bénin, quel que soit ton niveau.",
  },
  {
    question: "Quelles technologies ou langages sont autorisés ?",
    answer:
      "Tu es totalement libre : HTML/CSS, JavaScript, TypeScript, React, Three.js, Canvas, WebGL ou toute autre techno web. Ton sapin peut être en 2D ou en 3D.",
  },
  {
    question: "Peut-on participer en équipe ?",
    answer:
      "Non, le Christmas Dev Challenge est un défi individuel : chacun conçoit et présente son propre sapin.",
  },
  {
    question: "Que faut-il soumettre le jeudi 24 décembre ?",
    answer:
      "Tu déposes deux liens : l'URL de ta plateforme en ligne présentant ton sapin de Noël, et le lien vers ton dépôt GitHub public.",
  },
  {
    question: "Le code est-il évalué par le jury ?",
    answer:
      "Non, le code n'est pas noté : seul le rendu final compte. Le dépôt GitHub doit simplement rester public.",
  },
  {
    question: "Comment participer concrètement ?",
    answer:
      "Les inscriptions démarrent le 21 décembre. Il te suffit ensuite de rejoindre le groupe des participants. Le lien de soumission et toutes les annonces officielles y seront partagés.",
  },
] as const;

export function HomePage({
  headerCta,
  heroPrimaryCta,
  challengeEnd = DEFAULT_SUBMISSION_DEADLINE,
  criteria = DEFAULT_PUBLIC_CRITERIA,
}: {
  headerCta?: ReactNode;
  heroPrimaryCta?: ReactNode;
  challengeEnd?: string;
  criteria?: CriterionRecord[];
}) {
  const challengeEndLabel = formatChallengeEndLabel(challengeEnd);
  const criteriaTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);
  return (
    <div className="landing-winter relative isolate min-h-screen overflow-x-clip text-white">
      <StoryScroll />

      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="orb orb-a absolute -top-40 left-[10%] size-[40rem] rounded-full bg-blue-500/35" />
        <div className="orb orb-b absolute top-[30%] -right-40 size-[36rem] rounded-full bg-sky-400/25" />
        <div className="orb orb-c absolute bottom-[-15%] left-[-10%] size-[38rem] rounded-full bg-indigo-500/30" />
        <div className="aurora absolute inset-x-[-20%] top-[-10%] h-[60vh]" />
        <div className="grain absolute inset-0" />
      </div>
      <Snow />

      {/* Navbar flottante en verre */}
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
        <div className="glass-strong mx-auto flex max-w-[84rem] items-center justify-between gap-2 rounded-pill px-2 py-1.5 sm:gap-4 sm:px-3.5 sm:py-2">
          <a
            href="#accueil"
            className="flex min-w-0 items-center gap-2 rounded-pill py-1 pr-1 pl-1 font-mono text-[0.6875rem] tracking-tight whitespace-nowrap text-white transition-opacity hover:opacity-90 min-[400px]:text-xs min-[400px]:tracking-wide sm:gap-2.5 sm:pr-3"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-blue-950 sm:size-7">❄</span>
            <span>christmas_dev_challenge</span>
          </a>

          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {nav.map(([href, label]) => {
              if (href === "/resultats" && !showPublicResults) return null;
              const className =
                "rounded-pill px-4 py-2 text-sm font-medium text-sky-100/80 transition-colors hover:bg-white/10 hover:text-white";
              if (href.startsWith("/")) {
                return (
                  <Link key={href} href={href} className={className}>
                    {label}
                  </Link>
                );
              }
              return (
                <a key={href} href={href} className={className}>
                  {label}
                </a>
              );
            })}
          </nav>

          {headerCta ?? <HomeHeaderCta signedIn={false} />}
        </div>
      </header>

      <main id="accueil">
        {/* Hero : une boule à neige en verre, typographie éditoriale (INCHANGÉ) */}
        <section className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden px-5 pt-24 pb-12 sm:px-8 md:block md:pt-28 md:pb-10 lg:pt-28">
          <div className="relative mx-auto grid w-full max-w-[88rem] items-center gap-6 lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative z-20 order-2 lg:order-1">
              <h1 className="rise font-sans leading-[0.95] font-black tracking-[-0.06em]" style={{ animationDelay: "0.1s" }}>
                <span className="block text-[clamp(3.1rem,9.5vw,8.5rem)] leading-[0.92]">Code ton</span>
                <span className="serif-italic -mt-[0.1em] ml-[0.12em] block text-[clamp(3.6rem,12vw,11rem)] leading-[0.9] font-normal tracking-[-0.03em] text-sky-100">
                  sapin
                </span>
                <span className="outline-word mt-2.5 block text-[clamp(3.1rem,9.5vw,8.5rem)] leading-[1.02]">de Noël.</span>
              </h1>
              <p className="rise mt-6 max-w-md text-base leading-relaxed text-sky-100/80 sm:mt-7 sm:text-lg" style={{ animationDelay: "0.2s" }}>
                Un défi tranquille et fun : créer une plateforme pour présenter un sapin de Noël, tout simplement.
              </p>
              <div className="rise mt-7 flex flex-wrap gap-3" style={{ animationDelay: "0.3s" }}>
                {heroPrimaryCta ?? <HomeHeroCta signedIn={false} />}
                <a
                  href="#defi"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "glass h-12 rounded-pill border-white/20 px-6 text-base text-white hover:bg-white/15 hover:text-white",
                  )}
                >
                  Voir le défi
                </a>
              </div>
            </div>

            <div className="relative order-1 mx-auto hidden w-[min(66vw,22rem)] pt-4 sm:pt-8 md:block lg:order-2 lg:w-[min(38vw,34rem)] lg:pt-10">
              <div className="rise" style={{ animationDelay: "0.15s" }}>
                <SnowGlobe idPrefix="hero" />
              </div>

              <div
                className="glass-strong absolute -bottom-2 -left-6 z-10 hidden rounded-[1.5rem] px-5 py-4 md:block lg:-left-16"
                aria-hidden={false}
              >
                <Countdown
                  target={challengeEnd}
                  compact
                  label={challengeEndLabel}
                  doneLabel="Le challenge est terminé"
                />
              </div>
            </div>
          </div>

          <div className="glass-strong relative z-10 mx-auto mt-8 w-full max-w-md rounded-[1.5rem] px-4 py-4 min-[400px]:px-5 md:hidden">
            <Countdown
              target={challengeEnd}
              compact
              label={challengeEndLabel}
              doneLabel="Le challenge est terminé"
            />
          </div>
        </section>

        {/* Deux bandeaux croisés : transition cinétique vers le StoryScroll */}
        <div aria-hidden className="relative z-20 h-36 overflow-hidden sm:h-48 lg:h-56">
          <div className="absolute top-1/2 left-1/2 w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-6 border-y border-white/15 bg-blue-950/40 py-3 backdrop-blur-md">
            <div className="marquee-reverse flex w-max gap-6 font-mono text-sm whitespace-nowrap text-sky-100/70 uppercase sm:gap-10 sm:text-lg lg:text-xl">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-6 sm:gap-10">
                  {ticker.map((item) => (
                    <span key={item} className="flex items-center gap-6 sm:gap-10">
                      {item}
                      <span>·</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="absolute top-1/2 left-1/2 w-[140%] -translate-x-1/2 -translate-y-1/2 rotate-3 overflow-hidden border-y border-white/25 bg-white/10 py-3 backdrop-blur-xl sm:py-4">
            <div className="marquee flex w-max gap-6 font-sans text-2xl font-black tracking-[-0.03em] whitespace-nowrap uppercase min-[400px]:text-3xl sm:gap-10 sm:text-5xl lg:text-6xl">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex gap-6 sm:gap-10">
                  {ticker.map((item, i) => (
                    <span key={item} className={cn("flex items-center gap-6 sm:gap-10", i % 2 === 1 && "outline-word")}>
                      {item}
                      <span className="text-lg text-sky-200 sm:text-2xl">❄</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ==================================================================
            STORYSCROLL (Lenis + GSAP ScrollTrigger)
           ================================================================== */}
        <div id="story-flow" className="relative">

          {/* CHAPITRE 01 — LE DÉFI (ligne étendue du centre + losange rotatif + règles parallaxe) */}
          <section id="defi" className="relative scroll-mt-24 overflow-x-clip px-5 pt-16 pb-20 sm:px-8 lg:px-12 lg:pt-24 lg:pb-28">
            <div className="mx-auto max-w-[84rem]">

              <div className="grid gap-10 sm:gap-12 lg:grid-cols-12 lg:items-start lg:gap-12">
                <div data-anim="ch1-head" className="lg:sticky lg:top-28 lg:col-span-5">
                  <p className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.24em] text-sky-200/85 uppercase">
                    <span
                      aria-hidden
                      data-anim="spin-diamond"
                      className="inline-block size-2.5 rotate-45 bg-sky-200 shadow-[0_0_12px_#7dd3fc]"
                    />
                    Le défi
                  </p>
                  <h2 className="mt-5 font-sans text-[clamp(2rem,4.6vw,4rem)] leading-[1.04] font-black tracking-[-0.045em] text-white">
                    Créer une plateforme pour présenter{" "}
                    <span className="serif-italic font-normal text-sky-100">un sapin de Noël,</span>{" "}
                    <span className="outline-word">tout simplement.</span>
                  </h2>
                </div>

                {/* Index éditorial : filets fins, grands mots, pas de cartes */}
                <div className="relative lg:col-span-7">
                  <ol data-anim="ch1-list" className="rule-index relative border-t border-white/15">
                    {rules.map((rule) => (
                      <li key={rule.word} data-anim="rule-item" className="rule-row group relative border-b border-white/15">
                        <span
                          aria-hidden
                          data-anim="rule-line"
                          className="rule-line pointer-events-none absolute inset-x-0 -bottom-px h-px origin-left bg-gradient-to-r from-sky-200/80 via-sky-200/40 to-transparent"
                        />
                        <article
                          data-anim="rule-card"
                          className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 gap-y-2 py-6 min-[400px]:grid-cols-[2.25rem_minmax(0,1fr)] sm:grid-cols-[3rem_minmax(0,0.85fr)_minmax(0,1.15fr)] sm:items-baseline sm:gap-x-6 sm:py-9"
                        >
                          <span className="pt-2 font-mono text-xs tracking-[0.22em] text-sky-200/60 sm:pt-3">{rule.index}</span>
                          <h3 className="font-sans text-[clamp(2.1rem,4.6vw,4.25rem)] leading-[0.95] font-black tracking-[-0.05em] text-white transition-[color,transform] duration-500 group-hover:translate-x-1.5 group-hover:text-sky-100">
                            {rule.word}
                          </h3>
                          <p className="col-start-2 text-base leading-relaxed text-sky-100/80 sm:col-start-3 sm:text-lg">
                            {rule.text}
                          </p>
                        </article>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </section>


          {/* CHAPITRE 02 — manifeste : « Le code n'est pas noté. » puis « Seul le rendu compte. » */}
          <section id="livrables" aria-label="Le code n'est pas noté. Seul le rendu compte." className="livrables-section relative overflow-hidden">

            {/* Acte 1 — le manifeste (épinglé, révélé au scroll) */}
            <div
              data-anim="manifesto"
              className="manifesto-stage relative flex min-h-[100svh] flex-col items-center justify-center px-5 pt-24 pb-14 text-center sm:px-8 lg:px-12"
            >


              <p className="relative mt-8 max-w-full font-sans text-[clamp(2.1rem,8.2vw,7.5rem)] leading-[0.98] font-black tracking-[-0.055em] text-balance sm:mt-10">
                <span data-anim="manifesto-mask-1" className="manifesto-mask block pb-[0.08em]">
                  <span data-anim="manifesto-line-1" className="block text-white will-change-transform">
                    Le code n&apos;est pas noté.
                  </span>
                </span>
              </p>
              <p className="serif-italic relative mt-2 max-w-full text-[clamp(2.4rem,9.6vw,8.75rem)] leading-[1.02] font-normal tracking-[-0.03em] text-balance text-sky-100 sm:mt-3">
                <span data-anim="manifesto-mask-2" className="manifesto-mask block pb-[0.12em]">
                  <span data-anim="manifesto-line-2" className="block will-change-transform">
                    Seul le rendu compte.
                  </span>
                </span>
              </p>

            </div>

          </section>

          {/* ================================================================
              CHAPITRE 03 — QUATRE JOURS, UNE HISTOIRE
              Scène unique centrée : odomètre + jour empilé + chemin pointillé et playhead losange.
              Les jours à venir ne sont jamais dévoilés à l'avance.
             ================================================================ */}
          <section
            id="dates"
            aria-labelledby="dates-title"
            className="dates-section relative scroll-mt-0 overflow-hidden"
          >
            <div data-anim="dates-track" className="dates-track relative">
              {/* Panneau 0 : le titre seul, centré */}
              <div data-anim="dates-panel" className="dates-panel relative flex items-center justify-center px-5 pt-24 pb-12 text-center sm:px-10 sm:py-20">
                <div data-anim="dates-panel-inner" className="dates-panel-inner flex w-full max-w-5xl items-center justify-center will-change-transform">
                  <h2
                    id="dates-title"
                    data-anim="dates-intro-title"
                    className="font-sans text-[clamp(2.6rem,8.4vw,7.5rem)] leading-[0.96] font-black tracking-[-0.055em]"
                  >
                    Quatre jours,
                    <br />
                    <span className="serif-italic font-normal text-sky-100">une histoire</span>
                  </h2>
                </div>
              </div>

              {/* Panneaux 1 à 4 : un jour par panneau */}
              {dates.map((d) => (
                <div
                  key={d.day}
                  data-anim="dates-panel"
                  data-story-day={d.day}
                  className="dates-panel relative flex items-center justify-center px-5 pt-24 pb-12 text-center sm:px-10 sm:py-20"
                >
                  {d.highlight && (
                    <div
                      aria-hidden
                      data-anim="day-25-glow"
                      className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgb(125_211_252/0.28),transparent_66%)] sm:h-[42rem] sm:w-[42rem]"
                    />
                  )}
                  <article
                    data-anim="dates-panel-inner"
                    className="dates-panel-inner flex w-full max-w-5xl flex-col items-center will-change-transform"
                  >
                    <div className="flex max-w-full flex-wrap items-end justify-center gap-x-3 gap-y-1 sm:gap-x-5">
                      <span
                        data-anim="dates-number"
                        className={cn(
                          "inline-block font-sans text-[clamp(5.5rem,30vw,7.25rem)] leading-[0.85] font-black tracking-[-0.07em] will-change-transform sm:text-[10.5rem] lg:text-[13rem]",
                          d.highlight ? "date-day-finale" : "text-white",
                        )}
                      >
                        {d.day}
                      </span>
                      <span className="serif-italic mb-1.5 text-[clamp(1.6rem,8vw,1.875rem)] text-sky-100 sm:mb-3 sm:text-5xl lg:text-[3.25rem]">
                        {d.weekday}
                      </span>
                    </div>
                    <h3 className="mt-6 font-sans text-[clamp(1.6rem,7.5vw,1.875rem)] font-extrabold tracking-[-0.03em] text-balance text-white sm:mt-8 sm:text-4xl lg:text-[2.75rem]">
                      {d.title}
                    </h3>
                    <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-sky-100/90 sm:mt-4 sm:text-lg">
                      {d.text}
                    </p>
                  </article>
                </div>
              ))}
            </div>
          </section>


          {/* ================================================================
              CHAPITRE 04 — LE JURY
              Lettres dispersées qui convergent + bandes verticales en masque
             ================================================================ */}
          <section id="resultats" className="relative scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-28">
            <div className="mx-auto max-w-[84rem]">
              <h2
                data-anim="jury-title"
                className="mb-8 font-sans text-[clamp(2.25rem,6.4vw,5.75rem)] leading-[0.98] font-black tracking-[-0.05em] text-white sm:mb-14"
              >
                Ce que le jury <span className="serif-italic font-normal text-sky-100">évalue</span>
              </h2>

              <div
                data-anim="criteria-card"
                className="criteria-glass relative overflow-hidden rounded-[1.75rem] px-5 py-3 min-[400px]:px-6 sm:rounded-[2.5rem] sm:px-10 sm:py-6 lg:px-14"
              >
              <div data-anim="criteria-wrap" className="relative">
                {/* Bandes verticales glacées en masque décalé */}
                <div aria-hidden className="pointer-events-none absolute -inset-x-2 inset-y-0 -z-10 grid grid-cols-6 gap-3 opacity-35">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      data-anim="curtain-strip"
                      className="origin-top bg-gradient-to-b from-sky-300/14 via-white/[0.03] to-transparent"
                    />
                  ))}
                </div>


                {/* Critères en colonnes typographiques */}
                <ul data-anim="criteria-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
                  {criteria.map((criterion, index) => (
                    <li
                      key={criterion.id}
                      data-anim="criterion-card"
                      className="py-6 sm:py-8 md:py-8 lg:py-10"
                    >
                      <div className="flex h-full flex-col">
                        <span
                          aria-hidden
                          className="criterion-index font-sans text-6xl leading-none font-black tracking-[-0.07em] min-[400px]:text-7xl sm:text-8xl md:text-7xl lg:text-8xl"
                        >
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <h3 className="mt-4 font-sans text-2xl leading-tight font-extrabold tracking-[-0.03em] text-white sm:mt-8 sm:text-3xl md:mt-6 md:text-2xl lg:mt-8 lg:text-[2.25rem]">
                          {criterion.name}
                        </h3>
                        <p className="mt-3 font-mono text-sm text-sky-100/75">/ {criterion.maxScore}</p>
                      </div>
                    </li>
                  ))}
                </ul>

                <p
                  data-anim="criteria-note"
                  className="mt-2 inline-flex items-center gap-2.5 pt-2 font-mono text-xs text-sky-100/80 lg:mt-0"
                >
                  Barème total : {criteriaTotal} points.
                </p>
              </div>
              </div>
            </div>
          </section>

          {showPublicResults ? (
            <section id="annonce-resultats" className="relative scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
              <div className="mx-auto max-w-[84rem] border-t border-white/15 pt-12 sm:pt-16">
                <p className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.24em] text-sky-200/85 uppercase">
                  <span aria-hidden className="inline-block size-2.5 rotate-45 bg-sky-200 shadow-[0_0_12px_#7dd3fc]" />
                  25 décembre
                </p>
                <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-end">
                  <h2 className="font-sans text-[clamp(2.25rem,6.4vw,5.75rem)] leading-[0.98] font-black tracking-[-0.05em] text-white lg:col-span-7">
                    Les résultats{" "}
                    <span className="serif-italic font-normal text-sky-100">sont tombés</span>
                  </h2>
                  <div className="lg:col-span-5">
                    <p className="font-sans text-5xl leading-none font-black tracking-[-0.06em] text-white">01</p>
                    <p className="mt-3 font-sans text-2xl font-extrabold tracking-[-0.03em] text-white">
                      Aurore boréale
                    </p>
                    <p className="serif-italic mt-1 text-xl text-sky-100">Amina Diallo</p>
                    <p className="mt-4 text-base leading-relaxed text-sky-100/80 sm:text-lg">
                      Le premier sapin, le podium et le classement complet de l&apos;édition 2026.
                    </p>
                    <Link
                      href="/resultats"
                      className={cn(
                        buttonVariants(),
                        "mt-6 inline-flex h-12 rounded-pill bg-white px-6 text-base font-semibold text-blue-950 hover:bg-sky-100",
                      )}
                    >
                      Voir le classement
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {/* ================================================================
              CHAPITRE 05 — FAQ
              Accordéon glassmorphique compact avant l'appel à l'action final
             ================================================================ */}
          <section id="faq" aria-labelledby="faq-title" className="relative scroll-mt-24 px-4 py-16 min-[400px]:px-5 sm:px-8 sm:py-20 lg:px-12 lg:py-28">
            <div className="mx-auto max-w-[84rem]">
              <div className="mb-8 text-center sm:mb-14">
                <h2
                  id="faq-title"
                  data-anim="faq-title"
                  className="font-sans text-[clamp(2.25rem,6.4vw,5.75rem)] leading-[0.98] font-black tracking-[-0.05em] text-white"
                >
                  Questions{" "}
                  <span className="serif-italic font-normal text-sky-100">fréquentes</span>
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-balance text-sky-100/75 sm:text-lg">
                  L&apos;essentiel pour participer sereinement : inscriptions le 21, défi du 22 au 24 décembre.
                </p>
              </div>

              <div className="mx-auto w-full max-w-3xl">
                <FaqAccordion items={faqItems} />
              </div>
            </div>
          </section>

          {/* ÉPILOGUE — INSCRIPTIONS (grand zoom depuis le bas vers le footer) */}
          <section id="inscription" className="relative scroll-mt-24 px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-28">
            <div className="mx-auto max-w-[84rem]">
              <div data-anim="finale-card" className="finale-open relative border-t border-white/20 pt-10 sm:pt-16">
                <div className="grid gap-8 sm:gap-10 lg:grid-cols-12 lg:items-end lg:gap-10">
                  <div className="lg:col-span-6">
                    <h2 className="font-sans text-[clamp(2.9rem,8.5vw,7.25rem)] leading-[0.88] font-black tracking-[-0.06em]">
                      À toi de
                      <br />
                      <span className="serif-italic font-normal text-sky-100">jouer.</span>
                    </h2>
                  </div>

                  <div className="lg:col-span-6">
                    <p className="text-base leading-relaxed text-sky-100/80 sm:text-lg">
                      Les inscriptions démarrent le lundi 21 décembre 2026. Le challenge commence le mardi 22 décembre à 00h00 et se termine le jeudi 24 décembre à 23h59. Il est ouvert à tous les développeurs du Bénin.
                      Rejoins le groupe des participants pour suivre les annonces et échanger avec les autres devs.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-4 sm:mt-8">
                      <a
                        href="https://chat.whatsapp.com/JlUWg6r2KyIHga8yFuhs9e?s=cl&p=a&iam=2"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group-button glass-shine glass-strong inline-flex min-h-13 items-center justify-center rounded-pill border-sky-200/40 px-6 py-3 text-base font-semibold whitespace-nowrap text-white max-[359px]:w-full sm:min-h-14 sm:px-7 sm:text-lg"
                      >
                        Rejoindre le groupe
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Pied de page avec particules glacées subtiles */}
      <footer className="relative overflow-hidden border-t border-white/10 px-5 pb-16 sm:px-8 sm:pb-0 lg:px-12">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {footerParticles.map((pt, i) => (
            <span
              key={i}
              style={{ left: pt.left, top: pt.top, animationDelay: pt.delay }}
              className={cn("footer-particle absolute rounded-full bg-sky-200/60 shadow-[0_0_8px_#7dd3fc]", pt.size)}
            />
          ))}
        </div>
        <div className="relative mx-auto flex w-full max-w-[84rem] flex-col items-center justify-between gap-5 py-8 font-mono text-xs text-sky-100/60 sm:flex-row sm:gap-4">
          <p>christmas_dev_challenge © 2026</p>
          <nav aria-label="Liens de pied de page" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-6">
            <a href="#accueil" className="inline-flex min-h-8 items-center transition-colors hover:text-white">Accueil</a>
            <a href="#defi" className="inline-flex min-h-8 items-center transition-colors hover:text-white">Le défi</a>
            <a href="#dates" className="inline-flex min-h-8 items-center transition-colors hover:text-white">Les dates</a>
            <a href="#resultats" className="inline-flex min-h-8 items-center transition-colors hover:text-white">Le jury</a>
            {showPublicResults ? (
              <Link href="/resultats" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
                Résultats
              </Link>
            ) : null}
            <a href="#faq" className="inline-flex min-h-8 items-center transition-colors hover:text-white">FAQ</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
