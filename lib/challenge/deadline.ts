import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_SUBMISSION_DEADLINE } from "@/lib/challenge/constants";
import { getSupabaseEnv, hasSupabaseEnv } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { getLoggedFetch } from "@/lib/http/log-fetch";

export { DEFAULT_SUBMISSION_DEADLINE, formatChallengeEndLabel } from "@/lib/challenge/constants";

function readDeadline(value: unknown) {
  return typeof value === "string" && value ? value : null;
}

function createPublicClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: getLoggedFetch("server") },
  });
}

async function readDeadlineFromAdmin() {
  const admin = createAdminClient();
  if (!admin) return null;

  const { data, error } = await admin
    .from("challenge_settings")
    .select("submission_deadline")
    .eq("edition", "2026")
    .maybeSingle();

  if (error) return null;
  return readDeadline(data?.submission_deadline);
}

async function readDeadlineFromPublic() {
  if (!hasSupabaseEnv()) return null;

  try {
    const supabase = createPublicClient();
    const rpc = await supabase.rpc("public_submission_deadline");
    const rpcDeadline = !rpc.error ? readDeadline(rpc.data) : null;
    if (rpcDeadline) return rpcDeadline;

    const { data, error } = await supabase
      .from("challenge_settings")
      .select("submission_deadline")
      .eq("edition", "2026")
      .maybeSingle();

    if (!error) return readDeadline(data?.submission_deadline);
  } catch {
    // La home reste utilisable même si la lecture publique n'est pas encore ouverte.
  }

  return null;
}

export const getPublicSubmissionDeadline = cache(async function getPublicSubmissionDeadline() {
  await io();

  try {
    const adminDeadline = await readDeadlineFromAdmin();
    if (adminDeadline) return adminDeadline;
  } catch {
    // On retente ensuite la lecture publique, puis la valeur par défaut.
  }

  const publicDeadline = await readDeadlineFromPublic();
  return publicDeadline ?? DEFAULT_SUBMISSION_DEADLINE;
});
