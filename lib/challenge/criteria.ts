import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { DEFAULT_PUBLIC_CRITERIA } from "@/lib/challenge/criteria-data";
import type { CriterionRecord } from "@/lib/dashboard/types";

export { DEFAULT_PUBLIC_CRITERIA } from "@/lib/challenge/criteria-data";

type CriterionRow = {
  id: string;
  name: string;
  description: string | null;
  max_score: number | null;
};

export const getPublicCriteria = cache(async function getPublicCriteria(): Promise<CriterionRecord[]> {
  await io();

  try {
    const admin = createAdminClient();
    if (!admin) return DEFAULT_PUBLIC_CRITERIA;

    const { data, error } = await admin
      .from("criteria")
      .select("id, name, description, max_score")
      .order("created_at");

    if (error || !data?.length) return DEFAULT_PUBLIC_CRITERIA;

    return (data as CriterionRow[]).map((criterion) => ({
      id: criterion.id,
      name: criterion.name,
      description: criterion.description ?? "",
      maxScore: criterion.max_score ?? 20,
      isDefault: false,
    }));
  } catch {
    return DEFAULT_PUBLIC_CRITERIA;
  }
});
