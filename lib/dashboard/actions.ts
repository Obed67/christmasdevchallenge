"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidRole } from "@/lib/dashboard/access";
import type { UserRole } from "@/lib/dashboard/types";
import { DEFAULT_SUBMISSION_DEADLINE } from "@/lib/challenge/constants";
import { getErrorMessage } from "@/lib/errors";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, role: null as UserRole | null, fullName: "" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const role: UserRole = isValidRole(profile?.role) ? profile.role : "participant";
  const fullName =
    (typeof profile?.full_name === "string" && profile.full_name.trim()) ||
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    user.email?.split("@")[0] ||
    "Membre";

  return { supabase, user, role, fullName };
}

function refreshDashboard() {
  revalidatePath("/");
  revalidatePath("/resultats");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/participants");
  revalidatePath("/dashboard/soumissions");
  revalidatePath("/dashboard/jury");
  revalidatePath("/dashboard/evaluation");
  revalidatePath("/dashboard/criteres");
  revalidatePath("/dashboard/ma-soumission");
  revalidatePath("/dashboard/resultats");
}

export async function saveMySubmissionAction(input: {
  projectTitle: string;
  description: string;
  liveUrl: string;
  githubUrl: string;
  stack: string[];
}) {
  try {
  const { supabase, user, role, fullName } = await requireUser();
  if (!user) return { ok: false, message: "Connecte-toi pour soumettre ton sapin." };
  if (role !== "participant" && role !== "admin") {
    return { ok: false, message: "Seuls les participants peuvent déposer une soumission." };
  }

  if (role !== "admin") {
    const { data: settings, error: settingsError } = await supabase
      .from("challenge_settings")
      .select("submission_deadline")
      .eq("edition", "2026")
      .maybeSingle();
    const deadline =
      settingsError || typeof settings?.submission_deadline !== "string"
        ? DEFAULT_SUBMISSION_DEADLINE
        : settings.submission_deadline;
    if (new Date(deadline).getTime() < Date.now()) {
      return { ok: false, message: "Les dépôts sont clos : la date limite est dépassée." };
    }
  }

  const projectTitle = input.projectTitle.trim();
  const liveUrl = input.liveUrl.trim();
  const githubUrl = input.githubUrl.trim();

  if (projectTitle.length < 2) {
    return { ok: false, message: "Indique le titre de ton projet." };
  }

  try {
    const live = new URL(liveUrl);
    if (live.protocol !== "https:") {
      return { ok: false, message: "Le lien du sapin doit commencer par https://." };
    }
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  try {
    const github = new URL(githubUrl);
    const host = github.hostname.toLowerCase();
    if (
      github.protocol !== "https:" ||
      (host !== "github.com" && host !== "www.github.com") ||
      github.pathname.split("/").filter(Boolean).length < 2
    ) {
      return { ok: false, message: "Saisis le lien complet d'un dépôt GitHub public." };
    }
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  const payload = {
    participant_id: user.id,
    project_title: projectTitle,
    description: input.description.trim(),
    live_url: liveUrl,
    github_url: githubUrl,
    stack: input.stack.map((item) => item.trim()).filter(Boolean).slice(0, 8),
    updated_at: new Date().toISOString(),
  };

  const { data: existing } = await supabase
    .from("submissions")
    .select("id, status")
    .eq("participant_id", user.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("submissions").update(payload).eq("id", existing.id)
    : await supabase.from("submissions").insert({ ...payload, status: "soumis" });

  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  refreshDashboard();
  return {
    ok: true,
    message: existing
      ? "Ta soumission a bien été mise à jour."
      : `Ton sapin de Noël est bien soumis, ${fullName.split(" ")[0]}.`,
  };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function saveEvaluationAction(input: {
  submissionId: string;
  scores: Record<string, number>;
  comment: string;
  status: "brouillon" | "soumise";
}) {
  try {
  const { supabase, user, role } = await requireUser();
  if (!user) return { ok: false, message: "Connecte-toi pour évaluer." };
  if (role !== "jury" && role !== "admin") {
    return { ok: false, message: "Seuls le jury et l'administration peuvent noter." };
  }

  const { data: criteria } = await supabase.from("criteria").select("id, max_score");
  const scores: Record<string, number> = {};
  for (const criterion of criteria ?? []) {
    const raw = Number(input.scores[criterion.id] ?? 0);
    const maxScore = criterion.max_score ?? 20;
    scores[criterion.id] = Math.max(0, Math.min(maxScore, Number.isFinite(raw) ? raw : 0));
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("evaluations").upsert(
    {
      submission_id: input.submissionId,
      jury_id: user.id,
      scores,
      comment: input.comment.trim(),
      status: input.status,
      updated_at: now,
    },
    { onConflict: "submission_id,jury_id" },
  );

  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  refreshDashboard();
  return { ok: true, message: input.status === "soumise" ? "Évaluation soumise." : "Brouillon enregistré." };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function addCriterionAction(input: {
  name: string;
  description: string;
  maxScore: number;
}) {
  try {
  const { supabase, user, role } = await requireUser();
  if (!user || role !== "admin") {
    return { ok: false, message: "Seul un administrateur peut ajouter un critère." };
  }

  const name = input.name.trim();
  if (name.length < 2) {
    return { ok: false, message: "Indique un nom pour le critère." };
  }

  const { error } = await supabase.from("criteria").insert({
    name,
    description: input.description.trim() || "Critère complémentaire défini par l'organisation.",
    max_score: Math.max(5, Math.min(100, Math.round(input.maxScore || 20))),
    is_default: false,
  });

  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  refreshDashboard();
  return { ok: true, message: `Critère « ${name} » ajouté.` };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function removeCriterionAction(id: string) {
  try {
  const { supabase, user, role } = await requireUser();
  if (!user || role !== "admin") {
    return { ok: false, message: "Seul un administrateur peut supprimer un critère." };
  }

  const { data: criterion } = await supabase
    .from("criteria")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  if (!criterion) {
    return { ok: false, message: "Critère introuvable." };
  }

  const { error } = await supabase.from("criteria").delete().eq("id", id);
  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  refreshDashboard();
  return { ok: true, message: `Critère « ${criterion.name} » supprimé.` };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

async function requireAdmin() {
  const context = await requireUser();
  if (!context.user || context.role !== "admin") {
    return { ...context, admin: null, error: "Seul un administrateur peut supprimer cet élément." };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ...context,
      admin: null,
      error: "La clé d'administration Supabase n'est pas configurée.",
    };
  }

  return { ...context, admin, error: null };
}

export async function deleteParticipantAction(id: string) {
  try {
    const { supabase, user, admin, error } = await requireAdmin();
    if (error || !user || !admin) return { ok: false, message: error ?? "Suppression impossible." };
    if (!UUID_RE.test(id)) return { ok: false, message: "Participant introuvable." };
    if (id === user.id) {
      return { ok: false, message: "Tu ne peux pas supprimer ton propre compte." };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, full_name")
      .eq("id", id)
      .maybeSingle();

    if (!profile) return { ok: false, message: "Participant introuvable." };
    if (profile.role !== "participant") {
      return { ok: false, message: "Seuls les comptes participants peuvent être supprimés ici." };
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(id);
    if (deleteError) {
      return { ok: false, message: getErrorMessage(deleteError) };
    }

    refreshDashboard();
    return { ok: true, message: `${profile.full_name} a été supprimé.` };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function deleteSubmissionAction(id: string) {
  try {
    const { supabase, admin, error } = await requireAdmin();
    if (error || !admin) return { ok: false, message: error ?? "Suppression impossible." };
    if (!UUID_RE.test(id)) return { ok: false, message: "Soumission introuvable." };

    const { data: submission } = await supabase
      .from("submissions")
      .select("id, project_title")
      .eq("id", id)
      .maybeSingle();

    if (!submission) return { ok: false, message: "Soumission introuvable." };

    const { error: deleteError } = await supabase.from("submissions").delete().eq("id", id);
    if (deleteError) {
      return { ok: false, message: getErrorMessage(deleteError) };
    }

    refreshDashboard();
    return { ok: true, message: `La soumission « ${submission.project_title} » a été supprimée.` };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function deleteJuryMemberAction(input: {
  id: string;
  email: string;
  status: "actif" | "invite";
}) {
  try {
    const { supabase, user, admin, error } = await requireAdmin();
    if (error || !user || !admin) return { ok: false, message: error ?? "Suppression impossible." };

    const email = input.email.trim().toLowerCase();
    if (!email) return { ok: false, message: "Membre du jury introuvable." };

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, full_name, email")
      .ilike("email", email)
      .maybeSingle();

    if (profile?.id === user.id) {
      return { ok: false, message: "Tu ne peux pas supprimer ton propre compte." };
    }
    if (profile?.role === "admin") {
      return { ok: false, message: "Un compte administrateur ne peut pas être supprimé ici." };
    }

    const { error: inviteError } = await supabase
      .from("jury_invitations")
      .delete()
      .ilike("email", email);
    if (inviteError) {
      return { ok: false, message: getErrorMessage(inviteError) };
    }

    if (profile?.role === "jury") {
      const { error: deleteError } = await admin.auth.admin.deleteUser(profile.id);
      if (deleteError) {
        return { ok: false, message: getErrorMessage(deleteError) };
      }
    } else if (input.status === "actif" && UUID_RE.test(input.id) && input.id !== user.id) {
      const { data: activeProfile } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", input.id)
        .maybeSingle();
      if (activeProfile?.role === "jury") {
        const { error: deleteError } = await admin.auth.admin.deleteUser(activeProfile.id);
        if (deleteError) {
          return { ok: false, message: getErrorMessage(deleteError) };
        }
      }
    }

    refreshDashboard();
    return {
      ok: true,
      message:
        input.status === "invite"
          ? `L'invitation de ${email} a été supprimée.`
          : `${profile?.full_name ?? email} a été retiré du jury.`,
    };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function deleteEvaluationAction(id: string) {
  try {
    const { supabase, admin, error } = await requireAdmin();
    if (error || !admin) return { ok: false, message: error ?? "Suppression impossible." };
    if (!UUID_RE.test(id)) return { ok: false, message: "Évaluation introuvable." };

    const { data: evaluation } = await supabase
      .from("evaluations")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (!evaluation) return { ok: false, message: "Évaluation introuvable." };

    const { error: deleteError } = await supabase.from("evaluations").delete().eq("id", id);
    if (deleteError) {
      return { ok: false, message: getErrorMessage(deleteError) };
    }

    refreshDashboard();
    return { ok: true, message: "L'évaluation a été supprimée." };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function updateSubmissionDeadlineAction(deadlineIso: string) {
  try {
    const { supabase, user, role } = await requireUser();
    if (!user || role !== "admin") {
      return { ok: false, message: "Seul un administrateur peut modifier la date limite." };
    }

    const deadline = new Date(deadlineIso);
    if (Number.isNaN(deadline.getTime())) {
      return { ok: false, message: "Indique une date limite valide." };
    }

    const { error } = await supabase.from("challenge_settings").upsert({
      edition: "2026",
      submission_deadline: deadline.toISOString(),
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return { ok: false, message: getErrorMessage(error) };
    }

    refreshDashboard();
    return { ok: true, message: "La date limite de soumission a été mise à jour." };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}

export async function toggleResultsPublishedAction() {
  try {
  const { supabase, user, role } = await requireUser();
  if (!user || role !== "admin") {
    return { ok: false, message: "Seul un administrateur peut publier les résultats." };
  }

  const { data: settings } = await supabase
    .from("challenge_settings")
    .select("results_published")
    .eq("edition", "2026")
    .maybeSingle();

  const nextValue = !Boolean(settings?.results_published);
  const { error } = await supabase.from("challenge_settings").upsert({
    edition: "2026",
    results_published: nextValue,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    return { ok: false, message: getErrorMessage(error) };
  }

  refreshDashboard();
  return {
    ok: true,
    published: nextValue,
    message: nextValue
      ? "Les résultats sont maintenant publiés pour tous les participants."
      : "Les résultats sont de nouveau masqués aux participants.",
  };
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) };
  }
}
