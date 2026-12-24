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
  Minus,
  Plus,
  Save,
  Search,
} from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { AdminRowActions } from "@/components/dashboard/admin-row-actions";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import {
  TablePagination,
  useDashboardPagination,
} from "@/components/dashboard/table-pagination";
import { formatDashboardDateTime } from "@/lib/dashboard/format";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type {
  CriterionRecord,
  DashboardUser,
  EvaluationRecord,
  SubmissionRecord,
} from "@/lib/dashboard/types";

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

function clampScore(value: number, maxScore: number) {
  return Math.max(0, Math.min(maxScore, Number.isFinite(value) ? value : 0));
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
  const { saveEvaluation, deleteSubmission } = useDashboardMutations();

  const [query, setQuery] = React.useState("");
  const [queueFilter, setQueueFilter] = React.useState<QueueFilter>("tous");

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
  const pagination = useDashboardPagination(queue, `${query}|${queueFilter}`, 8);
  const maxTotal = criteria.reduce((sum, criterion) => sum + criterion.maxScore, 0);

  const openSubmission = React.useCallback(
    (submissionId: string) => {
      router.replace(`/dashboard/evaluation?submission=${encodeURIComponent(submissionId)}`, {
        scroll: false,
      });
    },
    [router],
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

  if (selectedSubmission) {
    return (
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
    );
  }

  return (
    <div className="min-w-0 space-y-8">
      <header className="space-y-3">
        <p className="font-mono text-[0.6875rem] tracking-[0.22em] text-sky-100/70 uppercase">
          Atelier du jury
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
          Noter les{" "}
          <span className="serif-italic font-normal text-sky-200">sapins</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
          Ouvre un projet, regarde le rendu, puis pose ta note critère par
          critère. {counts.pending} sapin{counts.pending > 1 ? "s" : ""} attend
          {counts.pending > 1 ? "ent" : ""} encore ton regard.
        </p>
      </header>

      <div className="grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-white/12 bg-white/10">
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
            className="w-full rounded-full border border-white/15 bg-white/[0.06] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-sky-100/45 focus:border-sky-200/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-200/40"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUEUE_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setQueueFilter(filter.value)}
              className={cn(
                "rounded-full px-3.5 py-2 text-xs font-medium transition-colors",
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

      {pagination.pageItems.length === 0 ? (
        <p className="rounded-2xl border border-white/12 bg-white/[0.04] px-5 py-10 text-center text-sm text-sky-100/70">
          {submissions.length === 0
            ? "Aucun sapin n'a encore été soumis."
            : "Aucun sapin ne correspond à ce filtre."}
        </p>
      ) : (
        <ol className="divide-y divide-white/10 overflow-hidden rounded-[1.5rem] border border-white/12">
          {pagination.pageItems.map((submission, index) => {
            const evaluation = evalBySubmission.get(submission.id);
            const status = myEvalStatus(evaluation);
            const total = evaluationTotal(evaluation, criteria);
            const gradeLabel = status === "evalue" ? "Revoir" : "Noter";
            const rank = (pagination.page - 1) * pagination.pageSize + index + 1;

            return (
              <li key={submission.id}>
                <article className="grid gap-4 px-4 py-5 sm:grid-cols-[3.5rem_minmax(0,1fr)_auto] sm:items-center sm:px-6">
                  <p className="font-mono text-sm text-sky-100/50">
                    {String(rank).padStart(2, "0")}
                  </p>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 className="truncate text-lg font-semibold text-white">
                        {submission.projectTitle}
                      </h2>
                      <span
                        className={cn(
                          "text-xs font-medium",
                          status === "evalue"
                            ? "text-emerald-200"
                            : status === "brouillon"
                              ? "text-amber-200"
                              : "text-sky-100/70",
                        )}
                      >
                        {statusLabel(status)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm text-sky-100/70">
                      {submission.participantName}
                    </p>
                    <p className="mt-2 text-xs text-sky-100/50">
                      Déposé le {formatDashboardDateTime(submission.submittedAt)}
                      {total !== null && evaluation?.status === "soumise"
                        ? ` · ${total} / ${maxTotal}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <a
                      href={submission.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-100/80 hover:text-white"
                    >
                      Sapin
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                    {user.effectiveRole === "admin" ? (
                      <AdminRowActions
                        label={`Actions pour ${submission.projectTitle}`}
                        actions={[
                          {
                            kind: "item",
                            label: gradeLabel,
                            onSelect: () => openSubmission(submission.id),
                          },
                          {
                            kind: "delete",
                            title: "Supprimer cette soumission",
                            description: `Le sapin « ${submission.projectTitle} » et toutes ses évaluations seront définitivement supprimés.`,
                            successTitle: "Soumission supprimée",
                            onConfirm: () => deleteSubmission(submission.id),
                          },
                        ]}
                      />
                    ) : (
                      <Button
                        type="button"
                        onClick={() => openSubmission(submission.id)}
                        className="bg-white text-[#050a1a] hover:bg-white/90"
                      >
                        {gradeLabel}
                      </Button>
                    )}
                    {user.effectiveRole === "admin" ? (
                      <Button
                        type="button"
                        onClick={() => openSubmission(submission.id)}
                        className="bg-white text-[#050a1a] hover:bg-white/90"
                      >
                        {gradeLabel}
                      </Button>
                    ) : null}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      )}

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

function QueueStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-[var(--dash-card)] px-4 py-4">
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
    <div className="min-w-0 space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-sky-100/80 transition-colors hover:text-white"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Tous les sapins
        </button>
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs tracking-[0.16em] text-sky-100/60 uppercase">
            {String(currentIndex + 1).padStart(2, "0")} / {String(submissionsCount).padStart(2, "0")}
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

      <header className="space-y-4 border-b border-white/10 pb-8">
        <p className="font-mono text-[0.6875rem] tracking-[0.22em] text-sky-100/70 uppercase">
          Fiche de notation
        </p>
        <h1 className="break-words text-4xl font-semibold tracking-tight text-white sm:text-6xl">
          {submission.projectTitle}
        </h1>
        <p className="serif-italic text-2xl text-sky-200 sm:text-3xl">
          {submission.participantName}
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={submission.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-medium text-[#050a1a]"
          >
            <Globe className="size-3.5" aria-hidden="true" />
            Ouvrir le sapin
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href={submission.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm font-medium text-white hover:bg-white/10"
          >
            <FolderGit2 className="size-3.5" aria-hidden="true" />
            Dépôt GitHub
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </header>

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-[1.5rem] border border-white/12 bg-white/[0.04]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="text-xs tracking-wide text-sky-100/60">Aperçu du rendu</p>
              <a
                href={submission.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-sky-100/80 hover:text-white"
              >
                Plein écran
              </a>
            </div>
            <iframe
              title={`Aperçu de ${submission.projectTitle}`}
              src={submission.liveUrl}
              className="h-[22rem] w-full bg-white sm:h-[28rem]"
              sandbox="allow-scripts allow-same-origin allow-popups"
            />
          </div>

          {submission.description ? (
            <p className="text-sm leading-relaxed text-sky-100/80">{submission.description}</p>
          ) : (
            <p className="text-sm text-sky-100/55">Aucune description fournie.</p>
          )}

          {submission.stack.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {submission.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-white/12 px-2.5 py-1 text-xs text-sky-100/80"
                >
                  {tech}
                </span>
              ))}
            </div>
          ) : null}
        </section>

        <section className="min-w-0 xl:sticky xl:top-4">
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
  const ratio = maxTotal > 0 ? Math.round((currentTotal / maxTotal) * 100) : 0;

  function setCriterionScore(criterionId: string, next: number, maxScore: number) {
    setScores((prev) => ({ ...prev, [criterionId]: clampScore(next, maxScore) }));
  }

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
    <div className="space-y-6 rounded-[1.75rem] border border-white/12 bg-[var(--dash-card)] p-5 sm:p-7">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-wide text-sky-100/60">Total en cours</p>
          <p className="mt-1 font-mono text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            {currentTotal}
            <span className="ml-1 text-lg text-sky-100/55">/ {maxTotal}</span>
          </p>
        </div>
        <p className="font-mono text-sm text-sky-200">{ratio}%</p>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-sky-200 transition-[width]"
          style={{ width: `${ratio}%` }}
        />
      </div>
      <p className="text-xs text-sky-100/65">
        {existingEval?.status === "soumise"
          ? "Tu peux encore ajuster ta note."
          : "Attribue une note à chaque critère, puis soumets."}
      </p>

      <div className="space-y-6">
        {criteria.length === 0 ? (
          <p className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 text-sm text-sky-100/70">
            Aucun critère d&apos;évaluation n&apos;est encore configuré.
          </p>
        ) : (
          criteria.map((criterion, index) => {
            const value = scores[criterion.id] ?? 0;
            return (
              <div key={criterion.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-[0.6875rem] tracking-[0.16em] text-sky-100/50">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <Label htmlFor={`score-${criterion.id}`} className="mt-1 text-sm font-medium text-white">
                      {criterion.name}
                    </Label>
                    <p className="mt-0.5 text-xs text-sky-100/65">{criterion.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Baisser la note de ${criterion.name}`}
                      onClick={() => setCriterionScore(criterion.id, value - 1, criterion.maxScore)}
                      className="flex size-8 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white/10"
                    >
                      <Minus className="size-3.5" aria-hidden="true" />
                    </button>
                    <input
                      id={`score-${criterion.id}`}
                      type="number"
                      min={0}
                      max={criterion.maxScore}
                      value={value}
                      onChange={(e) =>
                        setCriterionScore(criterion.id, Number(e.target.value) || 0, criterion.maxScore)
                      }
                      className="h-8 w-12 rounded-md bg-transparent text-center font-mono text-lg text-white focus-visible:ring-2 focus-visible:ring-sky-200/40 focus-visible:outline-none"
                    />
                    <span className="font-mono text-xs text-sky-100/55">/ {criterion.maxScore}</span>
                    <button
                      type="button"
                      aria-label={`Augmenter la note de ${criterion.name}`}
                      onClick={() => setCriterionScore(criterion.id, value + 1, criterion.maxScore)}
                      className="flex size-8 items-center justify-center rounded-full border border-white/15 text-white hover:bg-white/10"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={criterion.maxScore}
                  value={value}
                  onChange={(e) =>
                    setCriterionScore(criterion.id, Number(e.target.value), criterion.maxScore)
                  }
                  aria-label={`Note pour ${criterion.name}`}
                  className="w-full accent-sky-300"
                />
              </div>
            );
          })
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="jury-comment" className="text-white">
          Mot du jury
        </Label>
        <Textarea
          id="jury-comment"
          rows={4}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Ce qui fait tenir le sapin : atmosphère, idée, soin…"
          className="border-white/15 bg-white/[0.06] text-white placeholder:text-sky-100/40"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button
          type="button"
          variant="outline"
          disabled={saving !== null}
          onClick={() => handleSave("brouillon")}
          className="border-white/18 bg-white/8 text-white hover:bg-white/15"
        >
          <Save className="size-3.5" aria-hidden="true" />
          {saving === "brouillon" ? "Enregistrement…" : "Garder en brouillon"}
        </Button>
        <Button
          type="button"
          disabled={saving !== null}
          onClick={() => handleSave("soumise")}
          className="bg-white text-[#050a1a] hover:bg-white/90"
        >
          <Check className="size-3.5" aria-hidden="true" />
          {saving === "soumise" ? "Envoi…" : "Soumettre la note"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onNext}
          className="border-white/18 bg-white/8 text-white hover:bg-white/15"
        >
          Sapin suivant
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
