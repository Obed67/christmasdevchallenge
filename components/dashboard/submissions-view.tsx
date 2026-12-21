"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import { getSubmissionAverage } from "@/lib/dashboard/rank";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  CriterionRecord,
  DashboardUser,
  EvaluationRecord,
  JuryMemberRecord,
  SubmissionRecord,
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
  const { updateSubmissionDeadline } = useDashboardMutations();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("tous");
  const formattedDeadline = toDatetimeLocalValue(submissionDeadline);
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
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Soumissions{" "}
          <span className="serif-italic font-normal text-sky-200">reçues</span>
        </h1>
        <p className="max-w-2xl text-sm text-sky-100/75 sm:text-base">
          Tous les sapins déposés, leurs liens publics et l&apos;avancement des
          évaluations du jury.
        </p>
      </header>

      <section className="criteria-glass h-fit rounded-[1.75rem] p-5 sm:p-6">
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
            <div className="space-y-1.5">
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
                className="h-11 rounded-xl border-white/15 bg-white/[0.06] text-white [color-scheme:dark]"
              />
            </div>
            <Button
              type="submit"
              disabled={savingDeadline}
              className="h-11 rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90"
            >
              {savingDeadline ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

      <div className="criteria-glass overflow-hidden rounded-[1.75rem]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-5 py-3.5">Projet</TableHead>
              <TableHead className="px-5 py-3.5">Participant</TableHead>
              <TableHead className="px-5 py-3.5">Statut</TableHead>
              <TableHead className="px-5 py-3.5">Stack</TableHead>
              <TableHead className="px-5 py-3.5">Liens</TableHead>
              <TableHead className="px-5 py-3.5">Soumis le</TableHead>
              <TableHead className="px-5 py-3.5">Jury</TableHead>
              <TableHead className="px-5 py-3.5">Moyenne</TableHead>
              <TableHead className="px-5 py-3.5 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((sub) => {
              const { average, maxTotal, count } = getSubmissionAverage(
                sub.id,
                criteria,
                evaluations,
              );
              return (
                <TableRow key={sub.id}>
                  <TableCell className="px-5 py-4">
                    <p className="font-medium text-white">{sub.projectTitle}</p>
                    {sub.description && (
                      <p className="mt-1 max-w-xs truncate text-xs text-sky-100/60">
                        {sub.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <p className="text-sky-100/90">{sub.participantName}</p>
                    <p className="text-xs text-sky-100/55">{sub.participantEmail}</p>
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusText status={sub.status} />
                  </TableCell>
                  <TableCell className="whitespace-normal px-5 py-4 text-xs text-sky-100/80">
                    {sub.stack.length > 0 ? sub.stack.join(" · ") : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <div className="flex flex-col gap-1">
                      <a
                        href={sub.liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/80 hover:text-white"
                      >
                        Sapin
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                      <a
                        href={sub.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/80 hover:text-white"
                      >
                        GitHub
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    </div>
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {formatDashboardDateTime(sub.submittedAt)}
                  </TableCell>
                  <TableCell className="px-5 py-4 font-mono text-xs text-white">
                    {count} / {juryMembers.length}
                  </TableCell>
                  <TableCell className="px-5 py-4 font-mono text-xs text-sky-200">
                    {average !== null ? `${average} / ${maxTotal}` : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-right">
                    <Button
                      nativeButton={false}
                      render={
                        <Link
                          href={`/dashboard/evaluation?submission=${encodeURIComponent(sub.id)}`}
                        />
                      }
                      variant="outline"
                      size="sm"
                      className="border-white/18 bg-white/8 text-white hover:bg-white/15"
                    >
                      Évaluer
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="px-5 py-8 text-center text-sm text-sky-100/60">
                  {submissions.length === 0
                    ? "Aucun sapin n'a encore été soumis."
                    : "Aucune soumission trouvée pour ce filtre."}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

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
    <div className="criteria-glass rounded-2xl px-4 py-4">
      <p className="text-xs text-sky-100/65">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
