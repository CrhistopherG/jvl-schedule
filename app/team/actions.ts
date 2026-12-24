"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function leaveTeam() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) return "Please log in again.";

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("profile_id", userId);
  if (error) return "Could not leave the team. Try again.";

  revalidatePath("/", "layout");
  redirect("/");
}

export async function removeMember(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("team_members")
    .delete()
    .eq("profile_id", String(formData.get("profile_id") ?? ""))
    .select("profile_id");
  if (error || !data.length) return "Could not remove this player.";

  revalidatePath("/", "layout");
  return "";
}

export async function regenerateInvite(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("regenerate_invite_code", {
    target_team: String(formData.get("team_id") ?? ""),
  });
  if (error) return "Could not create a new link. Try again.";

  revalidatePath("/", "layout");
  return "New link created.";
}