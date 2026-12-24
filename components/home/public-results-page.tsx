"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { GlassTree } from "@/components/home/glass-tree";
import { HomeHeaderCta } from "@/components/home/home-auth-cta";
import { Snow } from "@/components/home/snow";
import { buttonVariants } from "@/components/ui/button";
import type { RankedSubmission } from "@/lib/dashboard/rank";
import { RankRevealList, rankRowStyle } from "@/components/rank-reveal-list";
import { cn } from "@/lib/utils";

const NAV = [
  ["/#defi", "Le défi"],
  ["/#dates", "Les dates"],
  ["/#resultats", "Le jury"],
  ["/resultats", "Résultats"],
  ["/#faq", "FAQ"],
] as const;

function formatScore(entry: RankedSubmission) {
  if (entry.averageScore === null) return "En cours";
  return `${entry.averageScore} / ${entry.maxPossibleScore}`;
}

const SPARKS = Array.from({ length: 36 }, (_, i) => ({
  left: 3 + ((i * 29) % 94),
  top: 6 + ((i * 47) % 88),
  size: 3 + (i % 4),
  delay: (i % 12) * 0.09,
  duration: 1.7 + (i % 5) * 0.28,
  star: i % 3 === 0,
}));

function ResultsSparkles() {
  return (
    <div aria-hidden className="results-sparkles pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {SPARKS.map((spark, index) => (
        <span
          key={index}
          className={cn("results-spark absolute", spark.star && "is-star")}
          style={{
            left: `${spark.left}%`,
            top: `${spark.top}%`,
            width: spark.size,
            height: spark.size,
            animationDelay: `${spark.delay}s, ${spark.delay + 0.9}s`,
            animationDuration: `0.9s, ${spark.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

function ResultsGlobe({ idPrefix }: { idPrefix: string }) {
  const arc = `${idPrefix}-arc`;
  return (
    <div className="globe relative mx-auto w-[min(78vw,22rem)] lg:w-[min(32vw,26rem)]">
      <svg viewBox="0 0 400 400" aria-hidden className="orbit-spin pointer-events-none absolute -inset-[12%] h-[124%] w-[124%]">
        <defs>
          <path id={arc} d="M200,200 m-176,0 a176,176 0 1,1 352,0 a176,176 0 1,1 -352,0" />
        </defs>
        <text className="fill-sky-100/80 font-mono text-[13px] tracking-[0.28em] uppercase">
          <textPath href={`#${arc}`}>premier sapin · édition 2026 · christmas_dev_challenge ·&nbsp;</textPath>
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

const CEREMONY_DAYS = ["22", "23", "24"] as const;
const CURTAIN_MS = 2800;

function Ceremony({
  playId,
  onEnter,
}: {
  playId: number;
  onEnter: () => void;
}) {
  const [step, setStep] = React.useState(0);
  const [leaving, setLeaving] = React.useState(false);
  const leavingRef = React.useRef(false);
  const leaveTimer = React.useRef<number | null>(null);

  const openPalmares = React.useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    leaveTimer.current = window.setTimeout(onEnter, CURTAIN_MS);
  }, [onEnter]);

  React.useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      onEnter();
      return;
    }

    leavingRef.current = false;
    setStep(0);
    setLeaving(false);
    const timers = [
      window.setTimeout(() => setStep(1), 500),
      window.setTimeout(() => setStep(2), 1200),
      window.setTimeout(() => setStep(3), 1900),
      window.setTimeout(() => setStep(4), 2800),
      window.setTimeout(() => setStep(5), 4000),
      window.setTimeout(() => setStep(6), 5200),
      window.setTimeout(() => openPalmares(), 7600),
    ];
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      if (leaveTimer.current) window.clearTimeout(leaveTimer.current);
    };
  }, [onEnter, openPalmares, playId]);

  return (
    <div
      className={cn(
        "results-ceremony fixed inset-0 z-50 overflow-hidden",
        leaving && "is-leaving",
      )}
    >
      <div aria-hidden className="results-ceremony-panel results-ceremony-panel-left" />
      <div aria-hidden className="results-ceremony-panel results-ceremony-panel-right" />

      <div className="results-ceremony-stage relative z-10 flex h-full flex-col justify-between px-5 py-8 sm:px-10 sm:py-10">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="aurora absolute inset-x-[-20%] top-[-8%] h-[55vh]" />
          <div className="grain absolute inset-0" />
        </div>
        <Snow />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <p className="font-mono text-[0.6875rem] tracking-[0.28em] text-sky-200/80 uppercase">
            Cérémonie · 25 décembre 2026
          </p>
          <button
            type="button"
            onClick={onEnter}
            className="font-mono text-[0.6875rem] tracking-[0.18em] text-sky-100/80 uppercase transition-colors hover:text-white"
          >
            Passer
          </button>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-5xl text-center">
          <div
            aria-hidden
            className={cn("results-ceremony-glow pointer-events-none", step >= 4 && "is-on")}
          />
          <p
            className={cn(
              "results-ceremony-line font-mono text-xs tracking-[0.32em] text-sky-200/80 uppercase",
              step >= 0 && "is-on",
            )}
          >
            Quatre jours, une histoire
          </p>

          <div className="relative mt-6 flex min-h-[clamp(8.5rem,30vw,14.5rem)] items-center justify-center">
            <div className={cn("results-ceremony-days absolute inset-0", step >= 4 && "is-gone")}>
              {CEREMONY_DAYS.map((day, index) => (
                <span
                  key={day}
                  className={cn(
                    "results-ceremony-day font-sans text-[clamp(2.4rem,8vw,4.6rem)] leading-none font-black tracking-[-0.06em] text-white/80",
                    step >= index + 1 && "is-on",
                  )}
                >
                  {day}
                </span>
              ))}
            </div>

            <p
              className={cn(
                "results-ceremony-finale date-day-finale font-sans text-[clamp(6.5rem,28vw,13rem)] leading-[0.78] font-black tracking-[-0.08em]",
                step >= 4 && "is-on",
              )}
            >
              25
            </p>
          </div>
          <p
            className={cn(
              "results-ceremony-line mt-6 font-mono text-xs tracking-[0.32em] text-sky-200/80 uppercase",
              step >= 5 && "is-on",
            )}
          >
            Le jury a délibéré
          </p>
          <h1
            className={cn(
              "results-ceremony-line mt-5 font-sans text-[clamp(2.4rem,8vw,5.8rem)] leading-[0.9] font-black tracking-[-0.055em]",
              step >= 6 && "is-on",
            )}
          >
            Les résultats
            <span className="serif-italic mt-1 block font-normal tracking-[-0.03em] text-sky-100">sont tombés.</span>
          </h1>
        </div>

        <div className="relative z-10 flex flex-col items-center gap-5">
          <div className="h-px w-40 overflow-hidden bg-white/15">
            <div
              className="results-ceremony-progress h-full bg-sky-100"
              style={{ transform: `scaleX(${Math.min(step, 6) / 6})` }}
            />
          </div>
          <button
            type="button"
            onClick={openPalmares}
            className={cn(
              buttonVariants(),
              "h-12 rounded-pill bg-white px-6 text-base font-semibold text-blue-950 hover:bg-sky-100",
            )}
          >
            Entrer dans le palmarès
            <ArrowDown className="size-4" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

export function PublicResultsPage({
  headerCta,
  ranked,
  published = true,
}: {
  headerCta?: React.ReactNode;
  ranked: RankedSubmission[];
  published?: boolean;
}) {
  const winner = ranked[0];
  const rest = ranked.slice(1);
  const [playId, setPlayId] = React.useState(0);
  const [entered, setEntered] = React.useState(false);
  const winnerComment = winner?.comments[0];
  const enter = React.useCallback(() => setEntered(true), []);
  const previousPlayId = React.useRef(playId);

  React.useEffect(() => {
    if (previousPlayId.current === playId) return;
    previousPlayId.current = playId;
    setEntered(false);
  }, [playId]);

  React.useEffect(() => {
    document.body.style.overflow = published && !entered ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [entered, published]);

  return (
    <div className="landing-winter relative isolate min-h-screen overflow-x-clip text-white">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="orb orb-a absolute -top-40 left-[10%] size-[40rem] rounded-full bg-blue-500/35" />
        <div className="orb orb-b absolute top-[30%] -right-40 size-[36rem] rounded-full bg-sky-400/25" />
        <div className="orb orb-c absolute bottom-[-15%] left-[-10%] size-[38rem] rounded-full bg-indigo-500/30" />
        <div className="aurora absolute inset-x-[-20%] top-[-10%] h-[60vh]" />
        <div className="grain absolute inset-0" />
      </div>
      <Snow />

      {published && !entered ? <Ceremony playId={playId} onEnter={enter} /> : null}
      {published && entered ? <ResultsSparkles /> : null}

      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4 lg:px-8">
        <div className="glass-strong mx-auto flex max-w-[84rem] items-center justify-between gap-2 rounded-pill px-2 py-1.5 sm:gap-4 sm:px-3.5 sm:py-2">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 rounded-pill py-1 pr-1 pl-1 font-mono text-[0.6875rem] tracking-tight whitespace-nowrap text-white transition-opacity hover:opacity-90 min-[400px]:text-xs min-[400px]:tracking-wide sm:gap-2.5 sm:pr-3"
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-blue-950 sm:size-7">❄</span>
            <span>christmas_dev_challenge</span>
          </Link>

          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {NAV.map(([href, label]) => {
              const current = href === "/resultats";
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "rounded-pill px-4 py-2 text-sm font-medium transition-colors",
                    current
                      ? "bg-white/10 text-white"
                      : "text-sky-100/80 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {headerCta ?? <HomeHeaderCta signedIn={false} />}
        </div>
      </header>

      <main key={playId} aria-hidden={published && !entered}>
        {!published ? (
          <section className="flex min-h-screen items-center justify-center px-5 pt-28 pb-16 text-center sm:px-8">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-3xl text-white sm:text-5xl">
                Les sapins sont en délibération.
              </h1>
              <p className="mt-6 font-[family-name:var(--font-display)] text-xl italic text-sky-100/80 sm:text-3xl">
                Reviens le 25 décembre.
              </p>
            </div>
          </section>
        ) : winner ? (
          <section id="premier-sapin" className="relative flex min-h-svh scroll-mt-24 items-center justify-center px-5 pt-36 pb-20 sm:px-8 sm:pt-40 sm:pb-24 lg:px-12" aria-labelledby="winner-title">
            <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center gap-10 lg:flex-row lg:gap-14">
              <div className="results-winner-block hidden shrink-0 lg:block">
                <ResultsGlobe idPrefix={`winner-${playId}`} />
              </div>
              <div className="results-winner-copy w-full max-w-xl text-center">
                <p className="font-mono text-xs tracking-[0.24em] text-sky-200/80 uppercase">Le sapin de Noël</p>
                <p className="mt-4 font-sans text-[clamp(5rem,16vw,10rem)] leading-[0.78] font-black tracking-[-0.08em]">01</p>
                <h1 id="winner-title" className="mt-5 font-sans text-[clamp(2.2rem,6vw,4.8rem)] leading-[0.95] font-black tracking-[-0.045em]">
                  {winner.submission.projectTitle}
                </h1>
                <p className="serif-italic mt-3 text-3xl text-sky-100 sm:text-4xl">{winner.submission.participantName}</p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-5">
                  <p className="font-mono text-3xl text-sky-100">{formatScore(winner)}</p>
                  <a
                    href={winner.submission.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants(),
                      "h-12 rounded-pill bg-white px-6 text-base font-semibold text-blue-950 hover:bg-sky-100",
                    )}
                  >
                    Voir le sapin
                    <ArrowUpRight className="size-4" aria-hidden />
                  </a>
                </div>
                {winnerComment ? (
                  <blockquote className="mt-8">
                    <p className="serif-italic text-xl text-sky-100 sm:text-2xl">“{winnerComment.comment}”</p>
                    <p className="mt-3 font-mono text-xs tracking-[0.16em] text-sky-200/70 uppercase">
                      {winnerComment.juryName}
                    </p>
                  </blockquote>
                ) : null}
              </div>
            </div>
          </section>
        ) : published ? (
          <section className="flex min-h-[70vh] items-center justify-center px-5 pt-28 pb-16 text-center">
            <div>
              <h1 className="font-sans text-3xl font-black tracking-[-0.04em] text-white sm:text-5xl">
                Aucun sapin classé
              </h1>
              <p className="mt-4 max-w-xl text-sm text-sky-100/75 sm:text-base">
                Le classement apparaîtra ici dès qu’une soumission aura été notée.
              </p>
            </div>
          </section>
        ) : null}

        {published && ranked.length > 0 ? (
        <section className="scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:px-12" aria-labelledby="ranking-title">
          <div className="mx-auto max-w-[84rem]">
            <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="ranking-title" className="font-sans text-[clamp(2.2rem,6vw,5rem)] leading-[0.95] font-black tracking-[-0.05em]">
                La suite <span className="serif-italic font-normal text-sky-100">du classement</span>
              </h2>
              <button
                type="button"
                onClick={() => setPlayId((value) => value + 1)}
                className="w-fit font-mono text-xs tracking-[0.16em] text-sky-200/80 uppercase transition-colors hover:text-white"
              >
                Revoir la cérémonie
              </button>
            </div>

            <RankRevealList className="border-t border-white/15">
              {rest.map((entry, index) => (
                <li
                  key={entry.submission.id}
                  className="rank-row-in border-b border-white/15"
                  style={rankRowStyle(index)}
                >
                  <article className="results-rank-row group grid gap-4 py-8 sm:grid-cols-[5.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-8">
                    <span className="font-sans text-4xl leading-none font-black tracking-[-0.06em] text-white/90 sm:text-5xl">
                      {String(index + 2).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-sans text-2xl font-extrabold tracking-[-0.03em] text-white sm:text-3xl">
                        {entry.submission.projectTitle}
                      </h3>
                      <p className="mt-1 text-sm text-sky-100/75">{entry.submission.participantName}</p>
                      <div className="mt-4 flex flex-wrap gap-4">
                        <a
                          href={entry.submission.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-sky-100 transition-colors hover:text-white"
                        >
                          Voir le sapin
                        </a>
                        <a
                          href={entry.submission.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-sky-100/70 transition-colors hover:text-white"
                        >
                          GitHub
                        </a>
                      </div>
                    </div>
                    <p className="font-mono text-xl text-sky-100">{formatScore(entry)}</p>
                  </article>
                </li>
              ))}
            </RankRevealList>
          </div>
        </section>
        ) : null}
      </main>

      <footer className="relative border-t border-white/10 px-5 sm:px-8 lg:px-12">
        <div className="mx-auto flex w-full max-w-[84rem] flex-col items-center justify-between gap-5 py-8 font-mono text-xs text-sky-100/60 sm:flex-row">
          <p>christmas_dev_challenge © 2026</p>
          <nav aria-label="Liens de pied de page" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
            <Link href="/" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
              Accueil
            </Link>
            <Link href="/#defi" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
              Le défi
            </Link>
            <Link href="/#dates" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
              Les dates
            </Link>
            <Link href="/#resultats" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
              Le jury
            </Link>
            <Link href="/resultats" className="inline-flex min-h-8 items-center text-white">
              Résultats
            </Link>
            <Link href="/#faq" className="inline-flex min-h-8 items-center transition-colors hover:text-white">
              FAQ
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
