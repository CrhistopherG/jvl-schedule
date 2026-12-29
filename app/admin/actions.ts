"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createTeam(_prev: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return "The team name must have 2 to 40 characters.";
  }

  const supabase = await createClient();
  const { error } = await supabase.from("teams").insert({ name });

  if (error?.code === "23505") return "That team name is taken.";
  if (error?.code === "42501") return "Only admins can create teams.";
  if (error) return "Could not create the team. Try again.";

  revalidatePath("/", "layout");
  return "Team created.";
}

export async function setCaptain(_prev: string, formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const captainId = String(formData.get("captain_id") ?? "") || null;

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_captain", {
    target_team: teamId,
    new_captain: captainId,
  });
  if (error) return "Could not change the captain. Try again.";

  revalidatePath("/", "layout");
  return "Captain updated.";
}

export async function renameTeam(_prev: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return "The team name must have 2 to 40 characters.";
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teams")
    .update({ name })
    .eq("id", String(formData.get("team_id") ?? ""))
    .select("id");
  if (error?.code === "23505") return "That team name is taken.";
  if (error || !data.length) return "Could not rename the team. Try again.";

  revalidatePath("/", "layout");
  return "Name saved.";
}

export async function deleteTeam(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("teams")
    .delete()
    .eq("id", String(formData.get("team_id") ?? ""))
    .select("id");
  if (error?.message.includes("team_has_results")) {
    return "This team has results. Withdraw it from the season instead.";
  }
  if (error || !data.length) return "Could not delete the team. Try again.";

  revalidatePath("/", "layout");
  redirect("/admin/teams");
}
