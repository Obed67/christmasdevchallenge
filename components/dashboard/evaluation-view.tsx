"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  FolderGit2,
  Globe,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
import { DashboardDataTable } from "@/components/dashboard/data-table";
import type { DashboardTableFeatures } from "@/components/dashboard/data-table-features";
import type { ColumnDef } from "@tanstack/react-table";
import { formatDashboardDateTime } from "@/lib/dashboard/format";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type {
  CriterionRecord,
  DashboardUser,
  EvaluationRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";

const SHEET_CLASS =
  "w-full overflow-y-auto border-[#6a87a3] bg-[#4d6d8c] text-[#f2f7fb] sm:max-w-xl [&_[data-slot=sheet-title]]:text-[#f2f7fb] [&_[data-slot=sheet-description]]:text-[#c5d4e2]";

type QueueFilter = "tous" | "a_noter" | "brouillon" | "evalue";

const QUEUE_FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "tous", label: "Tous" },
  { value: "a_noter", label: "À noter" },
  { value: "brouillon", label: "Brouillons" },
  { value: "evalue", label: "Évalués" },
];

function myEvalStatus(evaluation: EvaluationRecord | undefined) {
  if (evaluation?.status === "soumise") return "evalue" as const;
  if (evaluation?.status === "brouillon") return "brouillon" as const;
  return "a_noter" as const;
}

function statusLabel(status: ReturnType<typeof myEvalStatus>) {
  if (status === "evalue") return "Évalué";
  if (status === "brouillon") return "Brouillon";
  return "À noter";
}

function evaluationTotal(evaluation: EvaluationRecord | undefined, criteria: CriterionRecord[]) {
  if (!evaluation) return null;
  return criteria.reduce((sum, criterion) => sum + (evaluation.scores[criterion.id] ?? 0), 0);
}

export function EvaluationView({
  user,
  submissions,
  criteria,
  evaluations,
}: {
  user: DashboardUser;
  submissions: SubmissionRecord[];
  criteria: CriterionRecord[];
  evaluations: EvaluationRecord[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("submission");
  const { saveEvaluation, addCriterion, removeCriterion } = useDashboardMutations();

  const [criterionOpen, setCriterionOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [queueFilter, setQueueFilter] = React.useState<QueueFilter>("tous");
  const [newCritName, setNewCritName] = React.useState("");
  const [newCritDesc, setNewCritDesc] = React.useState("");
  const [newCritMax, setNewCritMax] = React.useState("20");

  const juryId = user.id;

  const evalBySubmission = React.useMemo(() => {
    const map = new Map<string, EvaluationRecord>();
    for (const evaluation of evaluations) {
      if (evaluation.juryId === juryId) map.set(evaluation.submissionId, evaluation);
    }
    return map;
  }, [evaluations, juryId]);

  const normalized = query.trim().toLowerCase();
  const queue = submissions.filter((sub) => {
    const status = myEvalStatus(evalBySubmission.get(sub.id));
    if (queueFilter !== "tous" && status !== queueFilter) return false;
    if (!normalized) return true;
    return (
      sub.projectTitle.toLowerCase().includes(normalized) ||
      sub.participantName.toLowerCase().includes(normalized) ||
      sub.stack.some((tech) => tech.toLowerCase().includes(normalized))
    );
  });

  const selectedSubmission = selectedId
    ? submissions.find((submission) => submission.id === selectedId) ?? null
    : null;
  const pagination = useDashboardPagination(queue, `${query}|${queueFilter}`, 3);
  const maxTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);

  const openSubmission = React.useCallback(
    (submissionId: string) => {
      router.replace(`/dashboard/evaluation?submission=${encodeURIComponent(submissionId)}`, {
        scroll: false,
      });
    },
    [router],
  );

  const queueColumns = React.useMemo<ColumnDef<DashboardTableFeatures, SubmissionRecord>[]>(
    () => [
      {
        accessorKey: "projectTitle",
        header: "Projet",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-white">{row.original.projectTitle}</p>
            {row.original.stack.length > 0 ? (
              <p className="mt-1 max-w-[12rem] truncate text-xs text-sky-100/60 sm:max-w-xs">
                {row.original.stack.join(" · ")}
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
        id: "status",
        header: "Statut",
        cell: ({ row }) => {
          const status = myEvalStatus(evalBySubmission.get(row.original.id));
          return (
            <span
              className={cn(
                "text-xs font-medium",
                status === "evalue"
                  ? "text-emerald-200"
                  : status === "brouillon"
                    ? "text-amber-200"
                    : "text-sky-100/75",
              )}
            >
              {statusLabel(status)}
            </span>
          );
        },
      },
      {
        id: "score",
        header: "Ma note",
        cell: ({ row }) => {
          const evaluation = evalBySubmission.get(row.original.id);
          const total = evaluationTotal(evaluation, criteria);
          return (
            <span className="font-mono text-xs text-sky-200">
              {total !== null && evaluation?.status === "soumise"
                ? `${total} / ${maxTotal}`
                : "—"}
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
        header: "Déposé le",
        cell: ({ row }) => (
          <span className="text-xs text-sky-100/80">
            {formatDashboardDateTime(row.original.submittedAt)}
          </span>
        ),
      },
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) => {
          const status = myEvalStatus(evalBySubmission.get(row.original.id));
          return (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openSubmission(row.original.id)}
              className="border-white/18 bg-white/8 text-white hover:bg-white/15"
            >
              {status === "evalue" ? "Revoir" : "Noter"}
            </Button>
          );
        },
      },
    ],
    [criteria, evalBySubmission, maxTotal, openSubmission],
  );

  const criteriaColumns = React.useMemo<ColumnDef<DashboardTableFeatures, CriterionRecord>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Critère",
        cell: ({ row }) => (
          <span className="font-medium text-white">{row.original.name}</span>
        ),
      },
      {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
          <span className="whitespace-normal text-sky-100/75">
            {row.original.description || "—"}
          </span>
        ),
      },
      {
        accessorKey: "maxScore",
        header: "Barème",
        cell: ({ row }) => (
          <span className="font-mono text-sky-200">/ {row.original.maxScore}</span>
        ),
      },
      {
        id: "action",
        header: "Action",
        meta: { className: "text-right" },
        cell: ({ row }) =>
          !row.original.isDefault ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Supprimer le critère ${row.original.name}`}
              onClick={async () => {
                try {
                  const res = await removeCriterion(row.original.id);
                  if (!res.ok) {
                    toastError(res.message);
                    return;
                  }
                  toastSuccess(res.message, "Critère supprimé");
                } catch (error) {
                  toastError(getErrorMessage(error));
                }
              }}
              className="text-sky-100/70 hover:bg-rose-400/12 hover:text-white"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          ) : (
            <span className="text-xs text-sky-100/45">Par défaut</span>
          ),
      },
    ],
    [removeCriterion],
  );

  if (!canAccessRoute(user.effectiveRole, "evaluation")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="le jury et les administrateurs"
      />
    );
  }

  const existingEval = selectedSubmission
    ? evalBySubmission.get(selectedSubmission.id) ?? null
    : null;

  const counts = {
    pending: submissions.filter((sub) => myEvalStatus(evalBySubmission.get(sub.id)) === "a_noter")
      .length,
    drafts: submissions.filter((sub) => myEvalStatus(evalBySubmission.get(sub.id)) === "brouillon")
      .length,
    done: submissions.filter((sub) => myEvalStatus(evalBySubmission.get(sub.id)) === "evalue").length,
  };

  function backToList() {
    router.replace("/dashboard/evaluation", { scroll: false });
  }

  const gradingQueue = queue.some((sub) => sub.id === selectedSubmission?.id)
    ? queue
    : submissions;

  function goToSibling(direction: -1 | 1) {
    if (!selectedSubmission || gradingQueue.length === 0) return;
    const index = gradingQueue.findIndex((sub) => sub.id === selectedSubmission.id);
    const nextIndex =
      index === -1 ? 0 : (index + direction + gradingQueue.length) % gradingQueue.length;
    const next = gradingQueue[nextIndex];
    if (next) openSubmission(next.id);
  }

  async function handleAddCriterion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      const res = await addCriterion({
        name: newCritName,
        description: newCritDesc,
        maxScore: Number(newCritMax) || 20,
      });
      if (!res.ok) {
        toastError(res.message, "Critère invalide");
        return;
      }
      toastSuccess(res.message, "Critère ajouté");
      setNewCritName("");
      setNewCritDesc("");
      setNewCritMax("20");
      setCriterionOpen(false);
    } catch (error) {
      toastError(getErrorMessage(error));
    }
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      {selectedSubmission ? (
        <GradingScreen
          submission={selectedSubmission}
          submissionsCount={gradingQueue.length}
          currentIndex={Math.max(
            0,
            gradingQueue.findIndex((sub) => sub.id === selectedSubmission.id),
          )}
          criteria={criteria}
          existingEval={existingEval}
          juryId={juryId}
          onBack={backToList}
          onPrev={() => goToSibling(-1)}
          onNext={() => goToSibling(1)}
          onSave={async (scores, comment, status) =>
            saveEvaluation({
              submissionId: selectedSubmission.id,
              scores,
              comment,
              status,
            })
          }
        />
      ) : (
        <>
          <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0 space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
                Évaluation{" "}
                <span className="serif-italic font-normal text-sky-200">des sapins</span>
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
                Choisis un projet dans la liste, ouvre le sapin, puis attribue tes
                notes. {counts.pending} projet{counts.pending > 1 ? "s" : ""} encore à
                noter.
              </p>
            </div>
            {user.effectiveRole === "admin" && (
              <Button
                type="button"
                onClick={() => setCriterionOpen(true)}
                className="h-10 w-full rounded-full bg-white px-5 text-sm font-medium text-[#050a1a] hover:bg-white/90 sm:w-auto"
              >
                <Plus className="size-4" aria-hidden="true" />
                Ajouter un critère
              </Button>
            )}
          </header>

          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
            <QueueStat label="À noter" value={counts.pending} />
            <QueueStat label="Brouillons" value={counts.drafts} />
            <QueueStat label="Évalués" value={counts.done} />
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
                placeholder="Rechercher un sapin, un participant…"
                className="w-full rounded-xl border border-white/15 bg-white/[0.06] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-sky-100/45 focus:border-sky-200/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-200/40"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUEUE_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setQueueFilter(filter.value)}
                  className={cn(
                    "rounded-xl px-3.5 py-2 text-xs font-medium transition-colors",
                    queueFilter === filter.value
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
            columns={queueColumns}
            data={pagination.pageItems}
            getRowId={(row) => row.id}
            emptyMessage={
              submissions.length === 0
                ? "Aucun sapin n'a encore été soumis."
                : "Aucun sapin ne correspond à ce filtre."
            }
          />

          <TablePagination
            page={pagination.page}
            pageCount={pagination.pageCount}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onPageChange={pagination.setPage}
          />

          {user.effectiveRole === "admin" && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-white">Critères d&apos;évaluation</h2>
              <DashboardDataTable
                columns={criteriaColumns}
                data={criteria}
                getRowId={(row) => row.id}
                emptyMessage="Aucun critère d'évaluation n'est encore configuré."
              />
            </section>
          )}
        </>
      )}

      {user.effectiveRole === "admin" && (
        <Sheet open={criterionOpen} onOpenChange={setCriterionOpen}>
          <SheetContent className={SHEET_CLASS}>
            <SheetHeader>
              <SheetTitle>Ajouter un critère</SheetTitle>
              <SheetDescription>
                Les trois critères de base restent actifs. Tu peux en ajouter
                d&apos;autres avant la délibération.
              </SheetDescription>
            </SheetHeader>
            <form onSubmit={handleAddCriterion} className="flex min-h-0 flex-1 flex-col">
              <div className="space-y-4 px-4">
                <div className="space-y-1.5">
                  <Label htmlFor="crit-name" className="text-[#f2f7fb]">
                    Nom du critère
                  </Label>
                  <Input
                    id="crit-name"
                    type="text"
                    required
                    value={newCritName}
                    onChange={(e) => setNewCritName(e.target.value)}
                    placeholder="Ex. : Ambiance sonore & interactions"
                    className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="crit-desc" className="text-[#f2f7fb]">
                    Description courte
                  </Label>
                  <Input
                    id="crit-desc"
                    type="text"
                    value={newCritDesc}
                    onChange={(e) => setNewCritDesc(e.target.value)}
                    placeholder="Ce que le jury observe sur ce point"
                    className="h-10 border-[#6a87a3] bg-[#456684] text-[#f2f7fb] placeholder:text-[#c5d4e2]"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="crit-max" className="text-[#f2f7fb]">
                    Barème maximum
                  </Label>
                  <Input
                    id="crit-max"
                    type="number"
                    min={5}
                    max={100}
                    value={newCritMax}
                    onChange={(e) => setNewCritMax(e.target.value)}
                    className="h-10 w-28 border-[#6a87a3] bg-[#456684] font-mono text-[#f2f7fb]"
                  />
                </div>
              </div>
              <SheetFooter>
                <Button
                  type="submit"
                  className="h-10 rounded-full bg-[#f2f7fb] text-[#1b3148] hover:bg-white"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Ajouter le critère
                </Button>
              </SheetFooter>
            </form>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

function QueueStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="criteria-glass h-fit min-w-0 rounded-2xl px-3 py-3 sm:px-4 sm:py-4">
      <p className="text-xs text-sky-100/65">{label}</p>
      <p className="mt-1 font-mono text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function GradingScreen({
  submission,
  submissionsCount,
  currentIndex,
  criteria,
  existingEval,
  juryId,
  onBack,
  onPrev,
  onNext,
  onSave,
}: {
  submission: SubmissionRecord;
  submissionsCount: number;
  currentIndex: number;
  criteria: CriterionRecord[];
  existingEval: EvaluationRecord | null;
  juryId: string;
  onBack: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSave: (
    scores: Record<string, number>,
    comment: string,
    status: "brouillon" | "soumise",
  ) => Promise<{ ok: boolean; message: string }>;
}) {
  return (
    <div className="min-w-0 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="outline"
          onClick={onBack}
          className="h-10 w-full border-white/18 bg-white/8 text-white hover:bg-white/15 sm:w-fit"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Retour à la liste
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-sky-100/65">
            Projet {currentIndex + 1} / {submissionsCount}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onPrev}
            className="border-white/18 bg-white/8 text-white hover:bg-white/15"
          >
            Précédent
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onNext}
            className="border-white/18 bg-white/8 text-white hover:bg-white/15"
          >
            Suivant
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-12">
        <section className="criteria-glass h-fit min-w-0 space-y-5 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-6 xl:col-span-5">
          <div className="space-y-2">
            <p className="text-xs tracking-wide text-sky-100/60">1. Consulter le projet</p>
            <h1 className="break-words text-2xl font-semibold text-white sm:text-3xl">{submission.projectTitle}</h1>
            <p className="break-words text-sm text-sky-100/70">
              Par {submission.participantName} · {submission.participantEmail}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={submission.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#050a1a]"
            >
              <Globe className="size-3.5" aria-hidden="true" />
              Ouvrir le sapin
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
            <a
              href={submission.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white hover:bg-white/12"
            >
              <FolderGit2 className="size-3.5" aria-hidden="true" />
              Dépôt GitHub
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>

          {submission.description ? (
            <p className="text-sm leading-relaxed text-sky-100/75">{submission.description}</p>
          ) : (
            <p className="text-sm text-sky-100/55">Aucune description fournie.</p>
          )}

          {submission.stack.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {submission.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-1 text-xs text-sky-100/80"
                >
                  {tech}
                </span>
              ))}
            </div>
          )}
        </section>

        <section className="criteria-glass h-fit min-w-0 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-6 xl:col-span-7">
          <EvaluationForm
            key={`${submission.id}-${juryId}-${criteria.map((c) => c.id).join(",")}-${existingEval?.updatedAt ?? "none"}`}
            submission={submission}
            criteria={criteria}
            existingEval={existingEval}
            onSave={onSave}
            onNext={onNext}
          />
        </section>
      </div>
    </div>
  );
}

function EvaluationForm({
  submission,
  criteria,
  existingEval,
  onSave,
  onNext,
}: {
  submission: SubmissionRecord;
  criteria: CriterionRecord[];
  existingEval: EvaluationRecord | null;
  onSave: (
    scores: Record<string, number>,
    comment: string,
    status: "brouillon" | "soumise",
  ) => Promise<{ ok: boolean; message: string }>;
  onNext: () => void;
}) {
  const [scores, setScores] = React.useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const criterion of criteria) {
      initial[criterion.id] = existingEval?.scores[criterion.id] ?? 0;
    }
    return initial;
  });
  const [comment, setComment] = React.useState(existingEval?.comment ?? "");
  const [saving, setSaving] = React.useState<"brouillon" | "soumise" | null>(null);

  const maxTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);
  const currentTotal = criteria.reduce((sum, criterion) => sum + (scores[criterion.id] ?? 0), 0);

  async function handleSave(status: "brouillon" | "soumise") {
    setSaving(status);
    try {
      const result = await onSave(scores, comment, status);
      if (!result.ok) {
        toastError(result.message);
        return;
      }
    } catch (error) {
      toastError(getErrorMessage(error));
      return;
    } finally {
      setSaving(null);
    }

    if (status === "soumise") {
      toastSuccess(
        `Évaluation enregistrée pour « ${submission.projectTitle} » (${currentTotal} / ${maxTotal}).`,
        "Note soumise",
      );
    } else {
      toastSuccess(
        `Brouillon sauvegardé pour « ${submission.projectTitle} ».`,
        "Brouillon enregistré",
      );
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-wide text-sky-100/60">2. Noter le projet</p>
        <h2 className="mt-1 text-base font-semibold text-white">Notation</h2>
        <p className="mt-1 text-xs text-sky-100/65">
          {existingEval?.status === "soumise"
            ? "Tu peux encore ajuster ta note."
            : "Attribue une note à chaque critère, puis soumets."}
        </p>
      </div>

      <div className="space-y-3">
        {criteria.length === 0 ? (
          <p className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 text-sm text-sky-100/70">
            Aucun critère d&apos;évaluation n&apos;est encore configuré.
          </p>
        ) : (
          criteria.map((criterion) => {
            const value = scores[criterion.id] ?? 0;
            return (
              <div
                key={criterion.id}
                className="rounded-2xl border border-white/12 bg-white/[0.04] p-4"
              >
                <div className="flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-start min-[420px]:justify-between">
                  <div className="min-w-0">
                    <Label htmlFor={`score-${criterion.id}`} className="text-sm font-medium text-white">
                      {criterion.name}
                    </Label>
                    <p className="mt-0.5 text-xs text-sky-100/65">{criterion.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Input
                      id={`score-${criterion.id}`}
                      type="number"
                      min={0}
                      max={criterion.maxScore}
                      value={value}
                      onChange={(e) => {
                        const next = Math.max(
                          0,
                          Math.min(criterion.maxScore, Number(e.target.value) || 0),
                        );
                        setScores((prev) => ({ ...prev, [criterion.id]: next }));
                      }}
                      className="h-8 w-16 border-white/15 bg-white/[0.06] text-center font-mono text-white"
                    />
                    <span className="font-mono text-xs text-sky-100/60">/ {criterion.maxScore}</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={criterion.maxScore}
                  value={value}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [criterion.id]: Number(e.target.value),
                    }))
                  }
                  aria-label={`Note pour ${criterion.name}`}
                  className="mt-3 w-full accent-sky-300"
                />
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="jury-comment" className="text-white">
          Commentaire du jury
        </Label>
        <Textarea
          id="jury-comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Points forts du rendu, atmosphère, originalité…"
          className="border-white/15 bg-white/[0.06] text-white placeholder:text-sky-100/40"
        />
      </div>

      <div className="flex flex-col gap-4 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-sky-100/75">
          Total attribué :{" "}
          <span className="font-mono text-lg font-semibold text-white">
            {currentTotal} / {maxTotal}
          </span>
        </p>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={saving !== null}
            onClick={() => handleSave("brouillon")}
            className="w-full border-white/18 bg-white/8 text-white hover:bg-white/15 sm:w-auto"
          >
            <Save className="size-3.5" aria-hidden="true" />
            {saving === "brouillon" ? "Enregistrement…" : "Brouillon"}
          </Button>
          <Button
            type="button"
            disabled={saving !== null}
            onClick={() => handleSave("soumise")}
            className="w-full bg-white text-[#050a1a] hover:bg-white/90 sm:w-auto"
          >
            <Check className="size-3.5" aria-hidden="true" />
            {saving === "soumise" ? "Envoi…" : "Soumettre"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onNext}
            className="w-full border-white/18 bg-white/8 text-white hover:bg-white/15 sm:w-auto"
          >
            Projet suivant
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
