"use client";

import { Award, ExternalLink, Eye, EyeOff, Trophy } from "lucide-react";
import { ResultsWaitingLetter } from "@/components/dashboard/results-waiting-letter";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import type { RankedSubmission } from "@/lib/dashboard/rank";
import type { DashboardUser } from "@/lib/dashboard/types";
import { RankRevealList, rankRowStyle } from "@/components/rank-reveal-list";
import { cn } from "@/lib/utils";

function formatScore(entry: RankedSubmission) {
  if (entry.averageScore === null) return "En cours";
  return `${entry.averageScore} / ${entry.maxPossibleScore}`;
}

function formatRank(rank: number) {
  return rank === 1 ? "1er" : `${rank}e`;
}

function scoreRatio(entry: RankedSubmission) {
  if (entry.averageScore === null || entry.maxPossibleScore <= 0) return 0;
  return Math.min(100, Math.round((entry.averageScore / entry.maxPossibleScore) * 100));
}

function ScoreBar({ entry }: { entry: RankedSubmission }) {
  const ratio = scoreRatio(entry);
  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-white/10"
      role="meter"
      aria-label={`Score de ${entry.submission.projectTitle}`}
      aria-valuemin={0}
      aria-valuemax={entry.maxPossibleScore}
      aria-valuenow={entry.averageScore ?? 0}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width]",
          entry.averageScore === null ? "bg-white/20" : "bg-sky-200",
        )}
        style={{ width: `${entry.averageScore === null ? 8 : ratio}%` }}
      />
    </div>
  );
}

function RankLinks({ entry }: { entry: RankedSubmission }) {
  const liveUrl = entry.submission.liveUrl.trim();
  const githubUrl = entry.submission.githubUrl.trim();
  if (!liveUrl && !githubUrl) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {liveUrl ? (
        <a
          href={liveUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-sky-100 transition-colors hover:text-white"
        >
          Voir le sapin
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      ) : null}
      {githubUrl ? (
        <a
          href={githubUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-sky-100/70 transition-colors hover:text-white"
        >
          GitHub
          <ExternalLink className="size-3.5" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}

function AdminDelete({
  entry,
  onDelete,
}: {
  entry: RankedSubmission;
  onDelete: (id: string) => Promise<{ ok: boolean; message: string }>;
}) {
  return (
    <AdminRowActions
      label={`Actions pour ${entry.submission.projectTitle}`}
      actions={[
        {
          kind: "delete",
          title: "Supprimer cette soumission",
          description: `Le sapin « ${entry.submission.projectTitle} » et toutes ses évaluations seront définitivement supprimés.`,
          successTitle: "Soumission supprimée",
          onConfirm: () => onDelete(entry.submission.id),
        },
      ]}
    />
  );
}

function RankingList({
  ranked,
  participantId,
  highlightMine,
  isAdmin,
  onDelete,
}: {
  ranked: RankedSubmission[];
  participantId: string;
  highlightMine: boolean;
  isAdmin: boolean;
  onDelete?: (id: string) => Promise<{ ok: boolean; message: string }>;
}) {
  if (ranked.length === 0) return null;

  return (
    <section className="criteria-glass overflow-hidden rounded-[1.5rem] sm:rounded-[1.75rem]">
      <div className="border-b border-white/10 px-4 py-4 sm:px-6">
        <h2 className="text-lg font-semibold text-white">Classement complet</h2>
        <p className="mt-1 text-sm text-sky-100/65">
          Moyennes calculées à partir des évaluations envoyées par le jury.
        </p>
      </div>
      <RankRevealList>
        {ranked.map((entry, index) => {
          const isMine = highlightMine && entry.submission.participantId === participantId;
          return (
            <li
              key={entry.submission.id}
              className={cn(
                "rank-row-in grid gap-3 border-b border-white/10 px-4 py-4 last:border-b-0 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:px-6",
                isMine && "results-rank-mine",
              )}
              style={rankRowStyle(index)}
            >
              <span className="font-sans text-2xl font-black tracking-[-0.05em] text-white">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0">
                <p className="break-words font-medium text-white">
                  {entry.submission.projectTitle}
                  {isMine ? (
                    <span className="ml-2 inline-flex rounded-full border border-white/15 bg-white/8 px-2 py-0.5 text-xs font-medium text-sky-200">
                      Toi
                    </span>
                  ) : null}
                </p>
                <p className="mt-0.5 text-sm text-sky-100/65">{entry.submission.participantName}</p>
                <div className="mt-3 max-w-md">
                  <ScoreBar entry={entry} />
                </div>
                <div className="mt-2">
                  <RankLinks entry={entry} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="sm:text-right">
                  <p className="font-mono text-sm text-white">{formatScore(entry)}</p>
                  <p className="text-xs text-sky-100/55">
                    {entry.evaluationsCount} note{entry.evaluationsCount > 1 ? "s" : ""}
                  </p>
                </div>
                {isAdmin && onDelete ? <AdminDelete entry={entry} onDelete={onDelete} /> : null}
              </div>
            </li>
          );
        })}
      </RankRevealList>
    </section>
  );
}

function CollectiveResults({
  user,
  resultsPublished,
  ranked,
}: {
  user: DashboardUser;
  resultsPublished: boolean;
  ranked: RankedSubmission[];
}) {
  const { toggleResultsPublished, deleteSubmission } = useDashboardMutations();
  const role = user.effectiveRole;
  const scored = ranked.filter((entry) => entry.averageScore !== null);
  const winner = scored[0] ?? null;
  const runnersUp = scored.slice(1, 3);
  const pendingCount = ranked.length - scored.length;

  async function handleTogglePublish() {
    try {
      const result = await toggleResultsPublished();
      if (!result.ok) {
        toastError(result.message);
        return;
      }
      toastSuccess(result.message, resultsPublished ? "Publication retirée" : "Résultats publiés");
    } catch (error) {
      toastError(getErrorMessage(error));
    }
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            {role === "jury" ? (
              <>
                Délibération{" "}
                <span className="serif-italic font-normal text-sky-200">& classement</span>
              </>
            ) : (
              <>
                Résultats{" "}
                <span className="serif-italic font-normal text-sky-200">2026</span>
              </>
            )}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
            {role === "admin"
              ? resultsPublished
                ? "Le classement est actuellement visible par tous les participants."
                : "Aperçu interne du classement : non encore publié aux participants."
              : "Synthèse en direct des moyennes pour préparer la décision finale."}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <span
            className={cn(
              "inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-medium",
              resultsPublished
                ? "border-emerald-200/30 bg-emerald-300/10 text-emerald-100"
                : "border-white/15 bg-white/8 text-sky-100",
            )}
          >
            {resultsPublished ? "Publiés" : "Non publiés"}
          </span>
          {role === "admin" ? (
            <button
              type="button"
              onClick={handleTogglePublish}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#050a1a] transition-transform hover:-translate-y-0.5 sm:w-fit"
            >
              {resultsPublished ? (
                <>
                  <EyeOff className="size-4" aria-hidden="true" />
                  <span>Masquer aux participants</span>
                </>
              ) : (
                <>
                  <Eye className="size-4" aria-hidden="true" />
                  <span>Publier les résultats</span>
                </>
              )}
            </button>
          ) : null}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Sapins classés", value: String(ranked.length), hint: "Soumissions reçues" },
          { label: "Déjà notés", value: String(scored.length), hint: "Moyenne calculée" },
          { label: "En attente", value: String(pendingCount), hint: "Pas encore de note" },
          {
            label: "Meilleure note",
            value: winner ? String(winner.averageScore) : "—",
            hint: winner ? `sur ${winner.maxPossibleScore}` : "Aucune note envoyée",
          },
        ].map((stat) => (
          <div key={stat.label} className="criteria-glass min-w-0 rounded-[1.5rem] p-4 sm:p-5">
            <p className="text-xs font-medium text-sky-100/70">{stat.label}</p>
            <p className="mt-3 break-words font-mono text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {stat.value}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-sky-100/60">{stat.hint}</p>
          </div>
        ))}
      </section>

      {winner ? (
        <section className="criteria-glass overflow-hidden rounded-[1.5rem] p-5 sm:rounded-[1.75rem] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="font-sans text-5xl leading-none font-black tracking-[-0.08em] text-white sm:text-6xl">
                  01
                </span>
                <Trophy className="size-6 text-amber-200" aria-hidden="true" />
              </div>
              <p className="mt-4 font-mono text-xs tracking-[0.16em] text-sky-200/80 uppercase">
                Premier sapin
              </p>
              <h2 className="mt-2 break-words text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                {winner.submission.projectTitle}
              </h2>
              <p className="serif-italic mt-2 text-2xl text-sky-100">{winner.submission.participantName}</p>
              <div className="mt-5">
                <RankLinks entry={winner} />
              </div>
            </div>
            <div className="flex items-end justify-between gap-4 lg:min-w-56 lg:flex-col lg:items-end">
              <div className="w-full lg:text-right">
                <p className="font-mono text-3xl font-semibold text-white">{formatScore(winner)}</p>
                <p className="mt-1 text-xs text-sky-100/60">
                  {winner.evaluationsCount} note{winner.evaluationsCount > 1 ? "s" : ""}
                </p>
                <div className="mt-3">
                  <ScoreBar entry={winner} />
                </div>
              </div>
              {role === "admin" ? (
                <AdminDelete entry={winner} onDelete={deleteSubmission} />
              ) : null}
            </div>
          </div>
          {winner.comments[0] ? (
            <blockquote className="mt-6 border-l border-white/20 pl-4">
              <p className="serif-italic text-lg text-sky-100 sm:text-xl">“{winner.comments[0].comment}”</p>
              <p className="mt-2 text-xs text-sky-200/70">{winner.comments[0].juryName}</p>
            </blockquote>
          ) : null}
        </section>
      ) : ranked.length > 0 ? (
        <section className="criteria-glass rounded-[1.5rem] p-6 sm:rounded-[1.75rem] sm:p-8">
          <h2 className="text-xl font-semibold text-white">Les notes arrivent</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-sky-100/75">
            {ranked.length} sapin{ranked.length > 1 ? "s" : ""} {ranked.length > 1 ? "sont" : "est"} déjà
            soumis. Le podium apparaîtra dès que le jury aura envoyé ses premières évaluations.
          </p>
        </section>
      ) : (
        <section className="criteria-glass rounded-[1.5rem] p-6 sm:rounded-[1.75rem] sm:p-8">
          <h2 className="text-xl font-semibold text-white">Aucun sapin à classer</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-sky-100/75">
            Dès qu’une soumission arrive, elle apparaît ici avec sa moyenne dès que le jury a envoyé ses notes.
          </p>
        </section>
      )}

      {runnersUp.length > 0 ? (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {runnersUp.map((entry, index) => (
            <article
              key={entry.submission.id}
              className="criteria-glass flex min-w-0 flex-col justify-between gap-5 rounded-[1.5rem] p-5 sm:rounded-[1.75rem] sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-sans text-4xl leading-none font-black tracking-[-0.06em] text-white">
                      {String(index + 2).padStart(2, "0")}
                    </p>
                    <Award className="size-5 text-sky-200/80" aria-hidden="true" />
                  </div>
                  <h2 className="mt-3 break-words text-xl font-semibold text-white">
                    {entry.submission.projectTitle}
                  </h2>
                  <p className="mt-1 text-sm text-sky-100/70">{entry.submission.participantName}</p>
                </div>
                {role === "admin" ? <AdminDelete entry={entry} onDelete={deleteSubmission} /> : null}
              </div>
              <div className="space-y-3">
                <ScoreBar entry={entry} />
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="font-mono text-2xl font-semibold text-white">{formatScore(entry)}</p>
                    <p className="text-xs text-sky-100/55">
                      {entry.evaluationsCount} note{entry.evaluationsCount > 1 ? "s" : ""}
                    </p>
                  </div>
                  <RankLinks entry={entry} />
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      <RankingList
        ranked={ranked}
        participantId={user.id}
        highlightMine={false}
        isAdmin={role === "admin"}
        onDelete={deleteSubmission}
      />
    </div>
  );
}

function ParticipantResults({
  user,
  ranked,
}: {
  user: DashboardUser;
  ranked: RankedSubmission[];
}) {
  const myRankIndex = ranked.findIndex(
    (entry) => entry.submission.participantId === user.id,
  );
  const myEntry = myRankIndex >= 0 ? ranked[myRankIndex] : null;
  const rankLabel = myEntry ? formatRank(myRankIndex + 1) : null;

  return (
    <div className="results-participant-letter mx-auto flex min-h-[calc(100svh-8.5rem)] min-w-0 max-w-3xl items-center pb-8">
      <h1 className="sr-only">Résultats 2026</h1>

      <section className="w-full px-2 text-center">
        <p
          className="results-letter-line font-[family-name:var(--font-display)] text-2xl leading-snug text-white sm:text-4xl"
          style={{ animationDelay: "0.15s" }}
        >
          Les résultats sont tombés.
        </p>

        {myEntry && rankLabel ? (
          <>
            <p
              className="results-letter-line mt-8 font-[family-name:var(--font-display)] text-xl italic text-sky-100/80 sm:text-2xl"
              style={{ animationDelay: "0.7s" }}
            >
              Tu termines
            </p>
            <p
              className="results-letter-line mt-2 font-[family-name:var(--font-display)] text-[clamp(4.5rem,16vw,8rem)] leading-none italic text-white"
              style={{ animationDelay: "1.05s" }}
            >
              {rankLabel}
            </p>
            <p
              className="results-letter-line mt-4 text-sm text-sky-100/70 sm:text-base"
              style={{ animationDelay: "1.35s" }}
            >
              parmi {ranked.length} sapin{ranked.length > 1 ? "s" : ""}
            </p>
            <h2
              className="results-letter-line mt-10 break-words font-[family-name:var(--font-display)] text-3xl italic text-sky-100 sm:text-4xl"
              style={{ animationDelay: "1.6s" }}
            >
              {myEntry.submission.projectTitle}
            </h2>
            <p
              className="results-letter-line mt-3 font-mono text-lg text-white"
              style={{ animationDelay: "1.85s" }}
            >
              {formatScore(myEntry)}
            </p>
            {myEntry.comments.length > 0 ? (
              <div
                className="results-letter-line mx-auto mt-8 max-w-xl space-y-6"
                style={{ animationDelay: "2.1s" }}
              >
                {myEntry.comments.map((comment, index) => (
                  <blockquote key={`${comment.juryName}-${index}`}>
                    <p className="font-[family-name:var(--font-display)] text-xl italic leading-relaxed text-sky-100 sm:text-2xl">
                      “{comment.comment}”
                    </p>
                    <p className="mt-3 text-sm text-sky-100/60">{comment.juryName}</p>
                  </blockquote>
                ))}
              </div>
            ) : null}
            <div
              className="results-letter-line mt-8 flex justify-center"
              style={{ animationDelay: "2.3s" }}
            >
              <RankLinks entry={myEntry} />
            </div>
          </>
        ) : (
          <p
            className="results-letter-line mx-auto mt-8 max-w-xl font-[family-name:var(--font-display)] text-xl italic leading-snug text-sky-100/80 sm:text-3xl"
            style={{ animationDelay: "0.7s" }}
          >
            Ton sapin n’apparaît pas encore dans le palmarès.
          </p>
        )}
      </section>
    </div>
  );
}

export function ResultsView({
  user,
  resultsPublished,
  ranked,
}: {
  user: DashboardUser;
  resultsPublished: boolean;
  ranked: RankedSubmission[];
}) {
  if (user.effectiveRole === "participant" && !resultsPublished) {
    return <ResultsWaitingLetter />;
  }

  if (user.effectiveRole === "participant") {
    return <ParticipantResults user={user} ranked={ranked} />;
  }

  return (
    <CollectiveResults
      user={user}
      resultsPublished={resultsPublished}
      ranked={ranked}
    />
  );
}
