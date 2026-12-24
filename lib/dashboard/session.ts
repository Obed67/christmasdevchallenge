import { cache } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { isValidRole } from "@/lib/dashboard/access";
import { DEFAULT_SUBMISSION_DEADLINE } from "@/lib/challenge/constants";
import { EMPTY_DASHBOARD_DATA, mapDashboardData } from "@/lib/dashboard/map-data";
import type { DashboardInitialData, DashboardUser, UserRole } from "@/lib/dashboard/types";

function isMissingSchema(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.message?.includes("schema cache") ||
    error.message?.includes("does not exist")
  );
}

function isMissingColumn(error: { code?: string; message?: string } | null, column: string) {
  if (!error) return false;
  return Boolean(error.message?.includes(column));
}

export const getDashboardContext = cache(async function getDashboardContext(): Promise<{
  user: DashboardUser;
  initialData: DashboardInitialData;
}> {
  if (!hasSupabaseEnv()) {
    redirect("/auth?mode=connexion");
  }

  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth?mode=connexion");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  if (isMissingSchema(profileError)) {
    const fallbackName =
      typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
        ? user.user_metadata.full_name.trim()
        : (user.email?.split("@")[0] ?? "Membre");

    return {
      user: {
        id: user.id,
        fullName: fallbackName,
        email: user.email ?? "",
        realRole: "participant",
        effectiveRole: "participant",
      },
      initialData: EMPTY_DASHBOARD_DATA,
    };
  }

  let role: UserRole = "participant";
  let fullName =
    typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : (user.email?.split("@")[0] ?? "Membre");

  if (profile) {
    if (isValidRole(profile.role)) role = profile.role;
    if (typeof profile.full_name === "string" && profile.full_name.trim()) {
      fullName = profile.full_name.trim();
    }
  } else {
    const { error: insertError } = await supabase.from("profiles").insert({
      id: user.id,
      full_name: fullName,
      email: user.email ?? "",
      role: "participant",
    });
    if (insertError && isMissingSchema(insertError)) {
      return {
        user: {
          id: user.id,
          fullName,
          email: user.email ?? "",
          realRole: "participant",
          effectiveRole: "participant",
        },
        initialData: EMPTY_DASHBOARD_DATA,
      };
    }
  }

  await supabase
    .from("profiles")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", user.id);

  const [criteriaRes, settingsRes, profilesWithSeenRes, juryInvWithInviterRes, submissionsRes, evalsRes, lastSignInsRes] =
    await Promise.all([
      supabase.from("criteria").select("id, name, description, max_score, is_default").order("created_at"),
      supabase
        .from("challenge_settings")
        .select("results_published, submission_deadline")
        .eq("edition", "2026")
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("id, full_name, email, role, specialty, created_at, last_seen_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("jury_invitations")
        .select("id, full_name, email, specialty, status, created_at, invited_by")
        .order("created_at", { ascending: false }),
      supabase
        .from("submissions")
        .select(
          "id, participant_id, project_title, description, live_url, github_url, stack, status, submitted_at, updated_at",
        )
        .order("submitted_at", { ascending: false }),
      supabase.from("evaluations").select("id, submission_id, jury_id, scores, comment, status, updated_at"),
      role === "admin" ? supabase.rpc("admin_last_sign_ins") : Promise.resolve({ data: [], error: null }),
    ]);

  const profilesRes = isMissingColumn(profilesWithSeenRes.error, "last_seen_at")
    ? await supabase
        .from("profiles")
        .select("id, full_name, email, role, specialty, created_at")
        .order("created_at", { ascending: false })
    : profilesWithSeenRes;

  const settingsResolved = isMissingColumn(settingsRes.error, "submission_deadline")
    ? await supabase.from("challenge_settings").select("results_published").eq("edition", "2026").maybeSingle()
    : settingsRes;

  const juryInvRes = isMissingColumn(juryInvWithInviterRes.error, "invited_by")
    ? await supabase
        .from("jury_invitations")
        .select("id, full_name, email, specialty, status, created_at")
        .order("created_at", { ascending: false })
    : juryInvWithInviterRes;

  if (
    isMissingSchema(criteriaRes.error) ||
    isMissingSchema(profilesRes.error) ||
    isMissingSchema(submissionsRes.error)
  ) {
    return {
      user: {
        id: user.id,
        fullName,
        email: user.email ?? "",
        realRole: role,
        effectiveRole: role,
      },
      initialData: EMPTY_DASHBOARD_DATA,
    };
  }

  return {
    user: {
      id: user.id,
      fullName,
      email: user.email ?? "",
      realRole: role,
      effectiveRole: role,
    },
    initialData: mapDashboardData({
      profiles: profilesRes.data ?? [],
      submissions: submissionsRes.data ?? [],
      criteria: criteriaRes.data ?? [],
      evaluations: evalsRes.data ?? [],
      invitations: juryInvRes.data ?? [],
      lastSignIns: lastSignInsRes.error ? [] : (lastSignInsRes.data ?? []),
      resultsPublished: Boolean(settingsResolved.data?.results_published),
      submissionDeadline:
        settingsResolved.data &&
        "submission_deadline" in settingsResolved.data &&
        typeof settingsResolved.data.submission_deadline === "string"
          ? settingsResolved.data.submission_deadline
          : DEFAULT_SUBMISSION_DEADLINE,
    }),
  };
});
