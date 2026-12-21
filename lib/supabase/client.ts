import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getLoggedFetch } from "@/lib/http/log-fetch";

export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createBrowserClient(url, publishableKey, {
    global: {
      fetch: getLoggedFetch("client"),
    },
  });
}
