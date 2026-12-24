"use client";

import * as React from "react";
import { ExternalLink, Search } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import type {
  DashboardUser,
  ParticipantRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";
import { formatDashboardDate, formatDashboardDateTime } from "@/lib/dashboard/format";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import { cn } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";

type StatusFilter = "tous" | "inscrit" | "soumis" | "evalue";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "tous", label: "Tous" },
  { value: "inscrit", label: "Inscrits" },
  { value: "soumis", label: "Soumis" },
  { value: "evalue", label: "Évalués" },
];

export function ParticipantsView({
  user,
  participants,
  submissions,
}: {
  user: DashboardUser;
  participants: ParticipantRecord[];
  submissions: SubmissionRecord[];
}) {
  const { deleteParticipant } = useDashboardMutations();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("tous");

  const submissionByParticipant = React.useMemo(
    () => new Map(submissions.map((submission) => [submission.participantId, submission])),
    [submissions],
  );

  const normalized = query.trim().toLowerCase();
  const filtered = participants.filter((p) => {
    if (statusFilter !== "tous" && p.status !== statusFilter) return false;
    if (!normalized) return true;
    return (
      p.fullName.toLowerCase().includes(normalized) ||
      p.email.toLowerCase().includes(normalized) ||
      (p.projectTitle ?? "").toLowerCase().includes(normalized)
    );
  });
  const pagination = useDashboardPagination(filtered, `${query}|${statusFilter}`, 10);

  const columns = React.useMemo<ColumnDef<DashboardTableFeatures, ParticipantRecord>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: "Nom complet",
        cell: ({ row }) => (
          <span className="font-medium text-white">{row.original.fullName}</span>
        ),
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => <span className="text-sky-100/80">{row.original.email}</span>,
      },
      {
        accessorKey: "status",
        header: "Statut",
        cell: ({ row }) => <StatusText status={row.original.status} />,
      },
      {
        accessorKey: "projectTitle",
        header: "Projet",
        cell: ({ row }) =>
          row.original.projectTitle ?? <span className="text-sky-100/40">—</span>,
      },
      {
        id: "stack",
        header: "Stack",
        cell: ({ row }) => {
          const stackLabel = row.original.stack?.length
            ? row.original.stack.join(" · ")
            : "—";
          return (
            <span
              className="block max-w-[10rem] truncate text-xs text-sky-100/80 sm:max-w-[14rem]"
              title={row.original.stack?.length ? stackLabel : undefined}
            >
              {stackLabel}
            </span>
          );
        },
      },
      {
        id: "github",
        header: "GitHub",
        cell: ({ row }) =>
          row.original.githubUrl ? (
            <a
              href={row.original.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/75 hover:text-white"
            >
              <span>Ouvrir</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-sky-100/40">—</span>
          ),
      },
      {
        accessorKey: "registeredAt",
        header: "Inscription",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDate(row.original.registeredAt)}
          </span>
        ),
      },
      {
        id: "submittedAt",
        header: "Soumission",
        cell: ({ row }) => {
          const submission = submissionByParticipant.get(row.original.id);
          return (
            <span className="text-xs text-sky-100/80">
              {submission ? formatDashboardDateTime(submission.submittedAt) : "—"}
            </span>
          );
        },
      },
      {
        accessorKey: "lastSignInAt",
        header: "Dernière connexion",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDateTime(row.original.lastSignInAt)}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) => (
          <AdminRowActions
            label={`Actions pour ${row.original.fullName}`}
            actions={[
              {
                kind: "delete",
                title: "Supprimer ce participant",
                description: `Le compte de ${row.original.fullName}, sa soumission et les évaluations associées seront définitivement supprimés.`,
                successTitle: "Participant supprimé",
                onConfirm: () => deleteParticipant(row.original.id),
              },
            ]}
          />
        ),
      },
    ],
    [deleteParticipant, submissionByParticipant],
  );

  if (!canAccessRoute(user.effectiveRole, "participants")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="les administrateurs uniquement"
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
          Participants{" "}
          <span className="serif-italic font-normal text-sky-200">inscrits</span>
        </h1>
        <p className="max-w-2xl text-sm text-sky-100/75 sm:text-base">
          Suivi des {participants.length} développeurs inscrits à l&apos;édition
          2026, de leur statut de soumission et de leurs liens publics.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-sky-100/50"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un nom, e-mail ou projet…"
            className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-sky-100/45 focus:border-sky-200/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-200/40"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                statusFilter === f.value
                  ? "bg-white text-[#050a1a]"
                  : "border border-white/12 bg-white/[0.05] text-sky-100/80 hover:bg-white/10 hover:text-white",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <DashboardDataTable
        columns={columns}
        data={pagination.pageItems}
        getRowId={(row) => row.id}
        emptyMessage={
          participants.length === 0
            ? "Aucun participant n'est encore inscrit."
            : "Aucun participant ne correspond à ta recherche."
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

function StatusText({ status }: { status: "inscrit" | "soumis" | "evalue" }) {
  const map = {
    inscrit: { dot: "bg-sky-300/70", text: "text-sky-100/75", label: "Inscrit" },
    soumis: { dot: "bg-amber-300", text: "text-amber-100", label: "Soumis" },
    evalue: { dot: "bg-emerald-300", text: "text-emerald-100", label: "Évalué" },
  }[status];

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", map.text)}>
      <span className={cn("size-1.5 rounded-full", map.dot)} aria-hidden="true" />
      {map.label}
    </span>
  );
}
