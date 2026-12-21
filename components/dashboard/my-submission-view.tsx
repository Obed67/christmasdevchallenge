"use client";

import * as React from "react";
import { FolderGit2, Globe, X } from "lucide-react";
import { AccessRestricted } from "@/components/dashboard/access-restricted";
import { canAccessRoute } from "@/lib/dashboard/access";
import { useDashboardMutations } from "@/lib/dashboard/client-mutations";
import { formatDashboardDeadline, isDeadlinePassed } from "@/lib/dashboard/format";
import { toastError, toastSuccess } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { DashboardUser, SubmissionRecord } from "@/lib/dashboard/types";

const FIELD_CLASS =
  "h-11 w-full rounded-xl border-white/15 bg-white/[0.06] px-3.5 text-sm text-white placeholder:text-sky-100/40 focus-visible:border-sky-200/50 focus-visible:ring-sky-200/20";

function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidGithubUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    const host = parsed.hostname.toLowerCase();
    return (
      parsed.protocol === "https:" &&
      (host === "github.com" || host === "www.github.com") &&
      parsed.pathname.split("/").filter(Boolean).length >= 2
    );
  } catch {
    return false;
  }
}

function statusCopy(status: SubmissionRecord["status"] | null) {
  if (status === "evalue") return { label: "Évalué", className: "text-emerald-200" };
  if (status === "en_evaluation") return { label: "En évaluation", className: "text-amber-200" };
  if (status === "soumis") return { label: "Déposé", className: "text-emerald-200" };
  return { label: "À déposer", className: "text-sky-100/75" };
}

export function MySubmissionView({
  user,
  submission,
  submissionDeadline,
}: {
  user: DashboardUser;
  submission: SubmissionRecord | null;
  submissionDeadline: string | null;
}) {
  const { saveMySubmission } = useDashboardMutations();
  const existing = submission;

  if (!canAccessRoute(user.effectiveRole, "ma-soumission")) {
    return (
      <AccessRestricted
        currentRole={user.effectiveRole}
        requiredDescription="les participants uniquement"
      />
    );
  }

  return (
    <MySubmissionForm
      key={existing ? `${existing.id}-${existing.updatedAt}` : "new"}
      existing={existing}
      deadline={submissionDeadline}
      onSave={saveMySubmission}
    />
  );
}

function MySubmissionForm({
  existing,
  deadline,
  onSave,
}: {
  existing: SubmissionRecord | null;
  deadline: string | null;
  onSave: (input: {
    projectTitle: string;
    description: string;
    liveUrl: string;
    githubUrl: string;
    stack: string[];
  }) => Promise<{ ok: boolean; message: string }>;
}) {
  const [projectTitle, setProjectTitle] = React.useState(existing?.projectTitle ?? "");
  const [liveUrl, setLiveUrl] = React.useState(existing?.liveUrl ?? "");
  const [githubUrl, setGithubUrl] = React.useState(existing?.githubUrl ?? "");
  const [stack, setStack] = React.useState<string[]>(existing?.stack ?? []);
  const [stackDraft, setStackDraft] = React.useState("");
  const [description, setDescription] = React.useState(existing?.description ?? "");
  const [errors, setErrors] = React.useState<{
    projectTitle?: string;
    liveUrl?: string;
    githubUrl?: string;
  }>({});
  const [saving, setSaving] = React.useState(false);

  const deadlinePassed = isDeadlinePassed(deadline);
  const titleOk = projectTitle.trim().length >= 2;
  const liveOk = isValidHttpsUrl(liveUrl);
  const githubOk = isValidGithubUrl(githubUrl);
  const status = statusCopy(existing?.status ?? null);
  const deadlineLabel = formatDashboardDeadline(deadline);

  function addStackTag(raw: string) {
    const value = raw.trim().replace(/,$/, "");
    if (!value) return;
    setStack((prev) => {
      if (prev.some((item) => item.toLowerCase() === value.toLowerCase()) || prev.length >= 8) {
        return prev;
      }
      return [...prev, value];
    });
    setStackDraft("");
  }

  function validate() {
    const nextErrors: typeof errors = {};
    if (!titleOk) nextErrors.projectTitle = "Indique le titre de ton projet.";
    if (!liveOk) nextErrors.liveUrl = "Saisis une URL publique valide commençant par https://";
    if (!githubOk) {
      nextErrors.githubUrl =
        "Saisis le lien complet d'un dépôt GitHub public (ex. : https://github.com/pseudo/depot).";
    }
    setErrors(nextErrors);
    return nextErrors;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (deadlinePassed) {
      toastError("Les dépôts sont clos : la date limite est dépassée.", "Dépôt fermé");
      return;
    }

    const nextErrors = validate();
    const firstError = Object.values(nextErrors)[0];
    if (firstError) {
      toastError(firstError, "Formulaire incomplet");
      return;
    }

    const pendingTag = stackDraft.trim();
    const nextStack = pendingTag
      ? [...stack, pendingTag]
          .filter(
            (item, index, list) =>
              list.findIndex((entry) => entry.toLowerCase() === item.toLowerCase()) === index,
          )
          .slice(0, 8)
      : stack;

    setSaving(true);
    try {
      const result = await onSave({
        projectTitle,
        description,
        liveUrl,
        githubUrl,
        stack: nextStack,
      });

      if (!result.ok) {
        toastError(result.message, "Enregistrement impossible");
        return;
      }

      toastSuccess(result.message, "Soumission enregistrée");
    } catch (error) {
      toastError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">
            Ma{" "}
            <span className="serif-italic font-normal text-sky-200">soumission</span>
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-sky-100/75 sm:text-base">
            Dépose le lien public de ton sapin et le dépôt GitHub. Tu peux modifier
            ton dossier jusqu&apos;au {deadlineLabel}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex max-w-full items-center rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white">
            Statut · <span className={cn("ml-1", status.className)}>{status.label}</span>
          </span>
          <span className="inline-flex max-w-full items-center break-words rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-sky-100/80">
            Date limite · {deadlineLabel}
          </span>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="criteria-glass h-fit min-w-0 space-y-6 rounded-[1.5rem] p-4 sm:rounded-[1.75rem] sm:p-8"
      >
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-white">Dossier du projet</h2>
          <p className="text-sm text-sky-100/70">
            Ces informations seront visibles par le jury dès l&apos;enregistrement.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sub-title" className="text-sky-100/90">
            Titre du projet
          </Label>
          <Input
            id="sub-title"
            type="text"
            required
            disabled={deadlinePassed}
            value={projectTitle}
            onChange={(e) => {
              setProjectTitle(e.target.value);
              if (errors.projectTitle) setErrors((prev) => ({ ...prev, projectTitle: undefined }));
            }}
            placeholder="Titre de ta plateforme"
            aria-invalid={errors.projectTitle ? true : undefined}
            className={FIELD_CLASS}
          />
          {errors.projectTitle && (
            <p className="text-xs text-rose-200">{errors.projectTitle}</p>
          )}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="sub-live" className="text-sky-100/90">
              URL du sapin en ligne
            </Label>
            <div className="flex min-w-0 gap-2">
              <Input
                id="sub-live"
                type="url"
                required
                disabled={deadlinePassed}
                value={liveUrl}
                onChange={(e) => {
                  setLiveUrl(e.target.value);
                  if (errors.liveUrl) setErrors((prev) => ({ ...prev, liveUrl: undefined }));
                }}
                placeholder="https://mon-sapin.vercel.app"
                aria-invalid={errors.liveUrl ? true : undefined}
                className={cn(FIELD_CLASS, "min-w-0 font-mono")}
              />
              <Button
                type="button"
                variant="outline"
                disabled={!liveOk}
                onClick={() => window.open(liveUrl.trim(), "_blank", "noopener,noreferrer")}
                className="h-11 shrink-0 border-white/15 bg-white/[0.06] px-3 text-white hover:bg-white/12"
              >
                <Globe className="size-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Vérifier</span>
              </Button>
            </div>
            {errors.liveUrl ? (
              <p className="text-xs text-rose-200">{errors.liveUrl}</p>
            ) : (
              <p className="text-xs text-sky-100/55">Le lien doit être public et en HTTPS.</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="sub-github" className="text-sky-100/90">
              Dépôt GitHub public
            </Label>
            <div className="flex min-w-0 gap-2">
              <Input
                id="sub-github"
                type="url"
                required
                disabled={deadlinePassed}
                value={githubUrl}
                onChange={(e) => {
                  setGithubUrl(e.target.value);
                  if (errors.githubUrl) setErrors((prev) => ({ ...prev, githubUrl: undefined }));
                }}
                placeholder="https://github.com/ton-pseudo/ton-sapin"
                aria-invalid={errors.githubUrl ? true : undefined}
                className={cn(FIELD_CLASS, "min-w-0 font-mono")}
              />
              <Button
                type="button"
                variant="outline"
                disabled={!githubOk}
                onClick={() => window.open(githubUrl.trim(), "_blank", "noopener,noreferrer")}
                className="h-11 shrink-0 border-white/15 bg-white/[0.06] px-3 text-white hover:bg-white/12"
              >
                <FolderGit2 className="size-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Ouvrir</span>
              </Button>
            </div>
            {errors.githubUrl ? (
              <p className="text-xs text-rose-200">{errors.githubUrl}</p>
            ) : (
              <p className="text-xs text-sky-100/55">Le dépôt doit être public.</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sub-stack" className="text-sky-100/90">
            Technologies utilisées
          </Label>
          <div className="rounded-xl border border-white/15 bg-white/[0.06] p-3">
            {stack.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-2">
                {stack.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-xs text-white"
                  >
                    {item}
                    {!deadlinePassed && (
                      <button
                        type="button"
                        onClick={() => setStack((prev) => prev.filter((entry) => entry !== item))}
                        className="text-sky-100/70 hover:text-white"
                        aria-label={`Retirer ${item}`}
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
            <Input
              id="sub-stack"
              type="text"
              value={stackDraft}
              onChange={(e) => setStackDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addStackTag(stackDraft);
                }
                if (e.key === "Backspace" && !stackDraft && stack.length > 0) {
                  setStack((prev) => prev.slice(0, -1));
                }
              }}
              onBlur={() => addStackTag(stackDraft)}
              placeholder={stack.length >= 8 ? "8 technologies maximum" : "Next.js, puis Entrée"}
              disabled={deadlinePassed || stack.length >= 8}
              className="h-9 border-0 bg-transparent px-1 text-white shadow-none placeholder:text-sky-100/40 focus-visible:ring-0"
            />
          </div>
          <p className="text-xs text-sky-100/55">Optionnel, jusqu&apos;à 8 technologies.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="sub-desc" className="text-sky-100/90">
            Courte description
          </Label>
          <Textarea
            id="sub-desc"
            rows={4}
            disabled={deadlinePassed}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Raconte en quelques lignes ton concept ou les interactions à tester…"
            className="min-h-28 rounded-2xl border-white/15 bg-white/[0.06] p-4 text-sm text-white placeholder:text-sky-100/40 focus-visible:border-sky-200/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={saving || deadlinePassed}
            className="h-11 w-full rounded-full bg-white px-6 text-sm font-medium text-[#050a1a] hover:bg-white/90 sm:w-auto"
          >
            {saving
              ? "Enregistrement…"
              : existing
                ? "Mettre à jour ma soumission"
                : "Soumettre mon sapin"}
          </Button>
          {deadlinePassed && (
            <p className="text-xs text-amber-200">Les dépôts sont clos.</p>
          )}
        </div>
      </form>
    </div>
  );
}
