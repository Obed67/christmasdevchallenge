"use client";

import { useRouter } from "next/navigation";
import {
  addCriterionAction,
  deleteEvaluationAction,
  deleteJuryMemberAction,
  deleteParticipantAction,
  deleteSubmissionAction,
  removeCriterionAction,
  saveEvaluationAction,
  saveMySubmissionAction,
  toggleResultsPublishedAction,
  updateSubmissionDeadlineAction,
} from "@/lib/dashboard/actions";
import { getErrorMessage } from "@/lib/errors";

export function useDashboardMutations() {
  const router = useRouter();

  async function refreshIfOk<T extends { ok: boolean }>(result: T) {
    if (result.ok) router.refresh();
    return result;
  }

  return {
    addJuryMember: async (input: { fullName: string; email: string; specialty: string }) => {
      try {
        const res = await fetch("/api/admin/jury", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, message: getErrorMessage(data.error ?? data) };
        }
        router.refresh();
        return { ok: true, message: data.message ?? "Membre du jury ajouté." };
      } catch (error) {
        return { ok: false, message: getErrorMessage(error) };
      }
    },
    addCriterion: async (input: { name: string; description: string; maxScore: number }) =>
      refreshIfOk(await addCriterionAction(input)),
    removeCriterion: async (id: string) => refreshIfOk(await removeCriterionAction(id)),
    deleteParticipant: async (id: string) => refreshIfOk(await deleteParticipantAction(id)),
    deleteSubmission: async (id: string) => refreshIfOk(await deleteSubmissionAction(id)),
    deleteJuryMember: async (input: { id: string; email: string; status: "actif" | "invite" }) =>
      refreshIfOk(await deleteJuryMemberAction(input)),
    deleteEvaluation: async (id: string) => refreshIfOk(await deleteEvaluationAction(id)),
    saveEvaluation: async (input: {
      submissionId: string;
      scores: Record<string, number>;
      comment: string;
      status: "brouillon" | "soumise";
    }) => refreshIfOk(await saveEvaluationAction(input)),
    saveMySubmission: async (input: {
      projectTitle: string;
      description: string;
      liveUrl: string;
      githubUrl: string;
      stack: string[];
    }) => refreshIfOk(await saveMySubmissionAction(input)),
    toggleResultsPublished: async () => refreshIfOk(await toggleResultsPublishedAction()),
    updateSubmissionDeadline: async (deadlineIso: string) =>
      refreshIfOk(await updateSubmissionDeadlineAction(deadlineIso)),
  };
}
