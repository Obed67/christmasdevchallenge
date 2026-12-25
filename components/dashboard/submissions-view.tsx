"use client";

import * as React from "react";
import { ExternalLink, Search } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import { getSubmissionAverage } from "@/lib/dashboard/rank";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import type { ColumnDef } from "@tanstack/react-table";
import {
  formatDashboardDateTime,
  formatDashboardDeadline,
  toDatetimeLocalValue,
} from "@/lib/dashboard/format";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  countActiveJuryMembers,
  type CriterionRecord,
  type DashboardUser,
  type EvaluationRecord,
  type JuryMemberRecord,
  type SubmissionRecord,
} from "@/lib/dashboard/types";

type StatusFilter = "tous" | SubmissionRecord["status"];

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "tous", label: "Tous" },
  { value: "soumis", label: "Déposés" },
  { value: "en_evaluation", label: "En évaluation" },
  { value: "evalue", label: "Évalués" },
];

function StatusText({ status }: { status: SubmissionRecord["status"] }) {
  const map = {
    soumis: { dot: "bg-amber-300", text: "text-amber-100", label: "Déposé" },
    en_evaluation: { dot: "bg-sky-300", text: "text-sky-100", label: "En évaluation" },
    evalue: { dot: "bg-emerald-300", text: "text-emerald-100", label: "Évalué" },
  }[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", map.text)}>
      <span className={cn("size-1.5 rounded-full", map.dot)} aria-hidden="true" />
      {map.label}
    </span>
  );
}

export function SubmissionsView({
  user,
  submissions,
  juryMembers,
  criteria,
  evaluations,
  submissionDeadline,
}: {
  user: DashboardUser;
  submissions: SubmissionRecord[];
  juryMembers: JuryMemberRecord[];
  criteria: CriterionRecord[];
  evaluations: EvaluationRecord[];
  submissionDeadline: string | null;
}) {
  const { updateSubmissionDeadline, deleteSubmission } = useDashboardMutations();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("tous");
  const formattedDeadline = toDatetimeLocalValue(submissionDeadline);
  const activeJuryCount = countActiveJuryMembers(juryMembers);
  const [deadlineDraftState, setDeadlineDraftState] = React.useState({
    source: submissionDeadline,
    value: formattedDeadline,
  });
  const deadlineDraft =
    deadlineDraftState.source === submissionDeadline
      ? deadlineDraftState.value
      : formattedDeadline;
  const [savingDeadline, setSavingDeadline] = React.useState(false);

  const normalized = query.trim().toLowerCase();
  const filtered = submissions.filter((sub) => {
    if (statusFilter !== "tous" && sub.status !== statusFilter) return false;
    if (!normalized) return true;
    return (
      sub.projectTitle.toLowerCase().includes(normalized) ||
      sub.participantName.toLowerCase().includes(normalized) ||
      sub.participantEmail.toLowerCase().includes(normalized) ||
      sub.stack.some((tech) => tech.toLowerCase().includes(normalized))
    );
  });
  const pagination = useDashboardPagination(filtered, `${query}|${statusFilter}`, 5);

  const columns = React.useMemo<ColumnDef<DashboardTableFeatures, SubmissionRecord>[]>(
    () => [
      {
        accessorKey: "projectTitle",
        header: "Projet",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-white">{row.original.projectTitle}</p>
            {row.original.description ? (
              <p className="mt-1 max-w-[12rem] truncate text-xs text-sky-100/60 sm:max-w-xs">
                {row.original.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "participantName",
        header: "Participant",
        cell: ({ row }) => (
          <div>
            <p className="text-sky-100/90">{row.original.participantName}</p>
            <p className="text-xs text-sky-100/55">{row.original.participantEmail}</p>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Statut",
        cell: ({ row }) => <StatusText status={row.original.status} />,
      },
      {
        id: "stack",
        header: "Stack",
        cell: ({ row }) => {
          const stackLabel =
            row.original.stack.length > 0 ? row.original.stack.join(" · ") : "—";
          return (
            <span
              className="block max-w-[10rem] truncate text-xs text-sky-100/80 sm:max-w-[14rem]"
              title={row.original.stack.length > 0 ? stackLabel : undefined}
            >
              {stackLabel}
            </span>
          );
        },
      },
      {
        id: "links",
        header: "Liens",
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <a
              href={row.original.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/80 hover:text-white"
            >
              Sapin
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
            <a
              href={row.original.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/80 hover:text-white"
            >
              GitHub
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          </div>
        ),
      },
      {
        accessorKey: "submittedAt",
        header: "Soumis le",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDateTime(row.original.submittedAt)}
          </span>
        ),
      },
      {
        id: "jury",
        header: "Jury",
        cell: ({ row }) => {
          const { count } = getSubmissionAverage(row.original.id, criteria, evaluations);
          return (
            <span className="font-mono text-xs text-white">
              {count} / {activeJuryCount}
            </span>
          );
        },
      },
      {
        id: "average",
        header: "Moyenne",
        cell: ({ row }) => {
          const { average, maxTotal } = getSubmissionAverage(
            row.original.id,
            criteria,
            evaluations,
          );
          return (
            <span className="font-mono text-xs text-sky-200">
              {average !== null ? `${average} / ${maxTotal}` : "—"}
            </span>
          );
        },
      },
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) => (
          <AdminRowActions
            label={`Actions pour ${row.original.projectTitle}`}
            actions={[
              {
                kind: "link",
                label: "Évaluer",
                href: `/dashboard/evaluation?submission=${encodeURIComponent(row.original.id)}`,
              },
              {
                kind: "delete",
                title: "Supprimer cette soumission",
                description: `Le sapin « ${row.original.projectTitle} » et toutes ses évaluations seront définitivement supprimés. Le compte participant reste actif.`,
                successTitle: "Soumission supprimée",
                onConfirm: () => deleteSubmission(row.original.id),
              },
            ]}
          />
        ),
      },
    ],
    [activeJuryCount, criteria, deleteSubmission, evaluations],
  );

  if (!canAccessRoute(user.effectiveRole, "soumissions")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="les administrateurs uniquement"
      />
    );
  }

  const counts = {
    total: submissions.length,
    submitted: submissions.filter((sub) => sub.status === "soumis").length,
    reviewing: submissions.filter((sub) => sub.status === "en_evaluation").length,
    evaluated: submissions.filter((sub) => sub.status === "evalue").length,
  };

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Soumissions{" "}
          <span className="serif-italic font-normal text-sky-200">reçues</span>
        </h1>
        <p className="max-w-2xl text-sm text-sky-100/75 sm:text-base">
          Tous les sapins déposés, leurs liens publics et l&apos;avancement des
          évaluations du jury.
        </p>
      </header>

      <section className="criteria-glass h-fit min-w-0 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Date limite de soumission</h2>
            <p className="text-sm text-sky-100/70">
              Après cette date, plus aucun dépôt ni modification ne sera possible.
              Actuellement : {formatDashboardDeadline(submissionDeadline)}.
            </p>
          </div>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!deadlineDraft) {
                toastError("Indique une date limite.", "Date invalide");
                return;
              }
              setSavingDeadline(true);
              try {
                const result = await updateSubmissionDeadline(new Date(deadlineDraft).toISOString());
                if (!result.ok) {
                  toastError(result.message);
                  return;
                }
                toastSuccess(result.message, "Date limite enregistrée");
              } catch (error) {
                toastError(getErrorMessage(error));
              } finally {
                setSavingDeadline(false);
              }
            }}
          >
            <div className="w-full space-y-1.5 sm:w-auto">
              <Label htmlFor="submission-deadline" className="text-sky-100/90">
                Date et heure
              </Label>
              <Input
                id="submission-deadline"
                type="datetime-local"
                required
                value={deadlineDraft}
                onChange={(e) =>
                  setDeadlineDraftState({
                    source: submissionDeadline,
                    value: e.target.value,
                  })
                }
                className="h-11 w-full rounded-xl border-white/15 bg-white/[0.06] text-white [color-scheme:dark] sm:w-auto"
              />
            </div>
            <Button
              type="submit"
              disabled={savingDeadline}
              className="h-11 w-full rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90 sm:w-auto"
            >
              {savingDeadline ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Sapins déposés" value={counts.total} />
        <StatCard label="En attente" value={counts.submitted} />
        <StatCard label="En évaluation" value={counts.reviewing} />
        <StatCard label="Évalués" value={counts.evaluated} />
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sky-100/50"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer par projet, participant ou techno…"
            className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-sky-100/45 focus:border-sky-200/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-200/40"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                statusFilter === filter.value
                  ? "bg-white text-[#050a1a]"
                  : "border border-white/12 bg-white/[0.05] text-sky-100/80 hover:bg-white/10 hover:text-white",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      <DashboardDataTable
        columns={columns}
        data={pagination.pageItems}
        getRowId={(row) => row.id}
        emptyMessage={
          submissions.length === 0
            ? "Aucun sapin n'a encore été soumis."
            : "Aucune soumission trouvée pour ce filtre."
        }
      />

      <TablePagination
        page={pagination.page}
        pageCount={pagination.pageCount}
        pageSize={pagination.pageSize}
        total={pagination.total}
        onPageChange={pagination.setPage}
      />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="criteria-glass min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-4">
      <p className="text-xs text-sky-100/65">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
