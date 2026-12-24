import { cache } from "react";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export const getIsSignedIn = cache(async function getIsSignedIn() {
  if (!hasSupabaseEnv()) return false;

  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return Boolean(user);
});
