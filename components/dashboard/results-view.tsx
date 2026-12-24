"use client";

import * as React from "react";
import { Award, ExternalLink, Eye, EyeOff, Trophy } from "lucide-react";
import { ResultsWaitingLetter } from "@/components/dashboard/results-waiting-letter";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import type { ColumnDef } from "@tanstack/react-table";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import type { RankedSubmission } from "@/lib/dashboard/rank";
import type { DashboardUser } from "@/lib/dashboard/types";

export function ResultsView({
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
  const participantId = user.id;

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

  const podium = ranked.slice(0, 3);
  const myRankIndex = ranked.findIndex(
    (entry) => entry.submission.participantId === participantId,
  );
  const myEntry = myRankIndex >= 0 ? ranked[myRankIndex] : null;

  const columns = React.useMemo<ColumnDef<DashboardTableFeatures, RankedSubmission>[]>(
    () => [
      {
        id: "rank",
        header: "Rang",
        cell: ({ row }) => (
          <span className="font-mono text-sky-200">#{row.index + 1}</span>
        ),
      },
      {
        id: "project",
        header: "Projet",
        cell: ({ row }) => (
          <span className="font-medium text-white">{row.original.submission.projectTitle}</span>
        ),
      },
      {
        id: "participant",
        header: "Participant",
        cell: ({ row }) => (
          <span className="text-sky-100/75">{row.original.submission.participantName}</span>
        ),
      },
      {
        id: "average",
        header: "Moyenne",
        cell: ({ row }) => (
          <span className="font-mono text-white">
            {row.original.averageScore !== null
              ? `${row.original.averageScore} / ${row.original.maxPossibleScore}`
              : "En attente"}
          </span>
        ),
      },
      {
        id: "links",
        header: "Liens",
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={row.original.submission.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-sky-200 hover:text-white"
            >
              <span>Sapin</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href={row.original.submission.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs text-sky-100/70 hover:text-white"
            >
              <span>GitHub</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </div>
        ),
      },
      ...(role === "admin"
        ? [
            {
              id: "action",
              header: "Action",
              meta: { className: "text-right" },
              cell: ({ row }: { row: { original: RankedSubmission } }) => (
                <AdminRowActions
                  label={`Actions pour ${row.original.submission.projectTitle}`}
                  actions={[
                    {
                      kind: "delete",
                      title: "Supprimer cette soumission",
                      description: `Le sapin « ${row.original.submission.projectTitle} » et toutes ses évaluations seront définitivement supprimés.`,
                      successTitle: "Soumission supprimée",
                      onConfirm: () => deleteSubmission(row.original.submission.id),
                    },
                  ]}
                />
              ),
            } satisfies ColumnDef<DashboardTableFeatures, RankedSubmission>,
          ]
        : []),
    ],
    [deleteSubmission, role],
  );

  // Vue Participant avant publication
  if (role === "participant" && !resultsPublished) {
    return <ResultsWaitingLetter />;
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            {role === "jury" ? (
              <>
                Délibération &amp;{" "}
                <span className="serif-italic font-normal text-sky-200">
                  classement
                </span>
              </>
            ) : (
              <>
                Résultats{" "}
                <span className="serif-italic font-normal text-sky-200">
                  2026
                </span>
              </>
            )}
          </h1>
          <p className="max-w-2xl text-sm text-sky-100/75 sm:text-base">
            {role === "admin"
              ? resultsPublished
                ? "Le classement est actuellement visible par tous les participants."
                : "Aperçu interne du classement : non encore publié aux participants."
              : role === "jury"
                ? "Synthèse en direct des moyennes pour préparer la décision finale du jeudi 24 décembre."
                : "Bravo à tous les développeurs pour leurs créations hivernales !"}
          </p>
        </div>

        {role === "admin" && (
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
        )}
      </header>

      {/* Carte personnelle du participant une fois publié */}
      {role === "participant" && myEntry && (
        <section className="criteria-glass min-w-0 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="break-words text-lg font-semibold text-white">
                Ton résultat · #{myRankIndex + 1} — {myEntry.submission.projectTitle}
              </h2>
              <p className="mt-1 text-xs text-sky-100/65">
                {myEntry.evaluationsCount} évaluation
                {myEntry.evaluationsCount > 1 ? "s" : ""} prise
                {myEntry.evaluationsCount > 1 ? "s" : ""} en compte
              </p>
            </div>
            <p className="font-mono text-2xl font-semibold text-sky-200">
              {myEntry.averageScore !== null
                ? `${myEntry.averageScore} / ${myEntry.maxPossibleScore}`
                : "En cours"}
            </p>
          </div>
          {myEntry.comments.length > 0 && (
            <div className="mt-4 space-y-2">
              {myEntry.comments.map((c, idx) => (
                <p
                  key={`${c.juryName}-${idx}`}
                  className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-relaxed text-sky-100/80"
                >
                  <span className="font-medium text-white">{c.juryName} :</span>{" "}
                  {c.comment}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Podium */}
      {podium.length > 0 && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {podium.map((entry, idx) => (
            <div
              key={entry.submission.id}
              className="criteria-glass flex min-w-0 flex-col justify-between gap-4 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-6"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-sky-200">
                    #{idx + 1}
                  </span>
                  {idx === 0 ? (
                    <Trophy className="size-5 text-amber-200" aria-hidden="true" />
                  ) : (
                    <Award className="size-5 text-sky-200/80" aria-hidden="true" />
                  )}
                </div>
                <h2 className="break-words text-lg font-semibold text-white">
                  {entry.submission.projectTitle}
                </h2>
                <p className="text-xs text-sky-100/65">
                  {entry.submission.participantName}
                </p>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="font-mono text-2xl font-semibold text-white">
                    {entry.averageScore !== null
                      ? `${entry.averageScore}`
                      : "—"}
                    <span className="text-sm font-normal text-sky-100/55">
                      {" "}
                      / {entry.maxPossibleScore}
                    </span>
                  </p>
                  <p className="text-[11px] text-sky-100/55">
                    {entry.evaluationsCount} note{entry.evaluationsCount > 1 ? "s" : ""}
                  </p>
                </div>
                <a
                  href={entry.submission.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-white hover:bg-white/15"
                >
                  <span>Sapin</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          ))}
        </section>
      )}

      <DashboardDataTable
        columns={columns}
        data={ranked}
        getRowId={(row) => row.submission.id}
        emptyMessage="Aucune soumission à classer pour le moment."
      />
    </div>
  );
}
