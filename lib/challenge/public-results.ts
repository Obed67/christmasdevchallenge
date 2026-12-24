import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRankedSubmissions, type RankedSubmission } from "@/lib/dashboard/rank";
import { mapDashboardData } from "@/lib/dashboard/map-data";

export type PublicResults = {
  published: boolean;
  ranked: RankedSubmission[];
};

const EMPTY_PUBLIC_RESULTS: PublicResults = {
  published: false,
  ranked: [],
};

export const getPublicResults = cache(async function getPublicResults(): Promise<PublicResults> {
  await io();

  try {
    const admin = createAdminClient();
    if (!admin) return EMPTY_PUBLIC_RESULTS;

    const { data: settings } = await admin
      .from("challenge_settings")
      .select("results_published")
      .eq("edition", "2026")
      .maybeSingle();

    const published = Boolean(settings?.results_published);
    if (!published) return EMPTY_PUBLIC_RESULTS;

    const [criteriaRes, submissionsRes, profilesRes, evaluationsRes] = await Promise.all([
      admin.from("criteria").select("id, name, description, max_score, is_default").order("created_at"),
      admin
        .from("submissions")
        .select(
          "id, participant_id, project_title, description, live_url, github_url, stack, status, submitted_at, updated_at",
        )
        .order("submitted_at", { ascending: false }),
      admin.from("profiles").select("id, full_name, email, role, specialty, created_at"),
      admin.from("evaluations").select("id, submission_id, jury_id, scores, comment, status, updated_at"),
    ]);

    if (criteriaRes.error || submissionsRes.error || profilesRes.error || evaluationsRes.error) {
      return { published: true, ranked: [] };
    }

    const mapped = mapDashboardData({
      profiles: profilesRes.data ?? [],
      submissions: submissionsRes.data ?? [],
      criteria: criteriaRes.data ?? [],
      evaluations: evaluationsRes.data ?? [],
      invitations: [],
      resultsPublished: true,
      submissionDeadline: null,
    });

    return {
      published: true,
      ranked: getRankedSubmissions(mapped.submissions, mapped.criteria, mapped.evaluations).map(
        (entry) => ({
          ...entry,
          submission: {
            ...entry.submission,
            participantEmail: "",
          },
        }),
      ),
    };
  } catch {
    return EMPTY_PUBLIC_RESULTS;
  }
});
