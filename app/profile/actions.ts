"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateDisplayName(_prev: string, formData: FormData) {
  const displayName = String(formData.get("display_name") ?? "").trim();
  if (displayName.length < 1 || displayName.length > 24) {
    return "Your name must have 1 to 24 characters.";
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return "Please log in again.";

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", userId)
    .select("id")
    .single();
  if (error) return "Could not save your name. Try again.";

  revalidatePath("/", "layout");
  return "Name saved.";
}