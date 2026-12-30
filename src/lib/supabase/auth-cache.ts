import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/**
 * Per-request deduplicated auth lookup so (app)/layout.tsx and page.tsx
 * share a single Supabase getUser() round-trip during server rendering.
 */
export const getCachedUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

/**
 * Per-request deduplicated profile lookup so layout + dashboard share one query.
 */
export const getCachedProfile = cache(async (userId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .single();
  return data;
});
