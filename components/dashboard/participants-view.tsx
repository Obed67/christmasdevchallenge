"use client";

import * as React from "react";
import { ExternalLink, Search } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { canAccessRoute } from "@/lib/dashboard/access";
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
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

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
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("tous");

  const submissionByParticipant = new Map(
    submissions.map((submission) => [submission.participantId, submission]),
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
  const pagination = useDashboardPagination(filtered, `${query}|${statusFilter}`, 8);

  if (!canAccessRoute(user.effectiveRole, "participants")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="les administrateurs uniquement"
      />
    );
  }

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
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

      <div className="criteria-glass overflow-hidden rounded-[1.75rem]">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-5 py-3.5">Nom complet</TableHead>
              <TableHead className="px-5 py-3.5">Email</TableHead>
              <TableHead className="px-5 py-3.5">Statut</TableHead>
              <TableHead className="px-5 py-3.5">Projet</TableHead>
              <TableHead className="px-5 py-3.5">Stack</TableHead>
              <TableHead className="px-5 py-3.5">GitHub</TableHead>
              <TableHead className="px-5 py-3.5">Inscription</TableHead>
              <TableHead className="px-5 py-3.5">Soumission</TableHead>
              <TableHead className="px-5 py-3.5">Dernière connexion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.pageItems.map((p) => {
              const submission = submissionByParticipant.get(p.id);
              return (
                <TableRow key={p.id}>
                  <TableCell className="px-5 py-4 font-medium text-white">
                    {p.fullName}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sky-100/80">{p.email}</TableCell>
                  <TableCell className="px-5 py-4">
                    <StatusText status={p.status} />
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sky-100/85">
                    {p.projectTitle ?? <span className="text-sky-100/40">—</span>}
                  </TableCell>
                  <TableCell className="whitespace-normal px-5 py-4 text-xs text-sky-100/80">
                    {p.stack?.length ? p.stack.join(" · ") : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    {p.githubUrl ? (
                      <a
                        href={p.githubUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/75 hover:text-white"
                      >
                        <span>Ouvrir</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-xs text-sky-100/40">—</span>
                    )}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {formatDashboardDate(p.registeredAt)}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {submission ? formatDashboardDateTime(submission.submittedAt) : "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-xs text-sky-100/80">
                    {formatDashboardDateTime(p.lastSignInAt)}
                  </TableCell>
                </TableRow>
              );
            })}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={9} className="px-5 py-8 text-center text-sm text-sky-100/60">
                  {participants.length === 0
                    ? "Aucun participant n'est encore inscrit."
                    : "Aucun participant ne correspond à ta recherche."}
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
