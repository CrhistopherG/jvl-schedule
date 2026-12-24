"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function joinTeam(_prev: string, formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return "Enter an invite code.";

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return "Please log in again.";

  const { error } = await supabase.rpc("join_team", { invite_code: code });
  if (error?.message === "invalid_code") {
    return "This invite is invalid or has been replaced.";
  }
  if (error?.message === "already_on_team") return "You are already on a team.";
  if (error) return "Could not join the team. Try again.";

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  revalidatePath("/", "layout");
  redirect(profile?.display_name ? "/team" : "/profile");
}