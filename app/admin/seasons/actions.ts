"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createSeason(_prev: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 40) {
    return "The season name must have 2 to 40 characters.";
  }

  const supabase = await createClient();
  const { error } = await supabase.from("seasons").insert({ name });
  if (error?.code === "23505") return "That season already exists.";
  if (error) return "Could not create the season. Try again.";

  revalidatePath("/", "layout");
  return "Season created. Make it current when it starts.";
}

export async function setCurrentSeason(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_current_season", {
    target_season: String(formData.get("season_id") ?? ""),
  });
  if (error) return "Could not change the season. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function deleteSeason(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .delete()
    .eq("id", String(formData.get("season_id") ?? ""))
    .select("id");
  if (error?.code === "23503") return "This season has rounds.";
  if (error || !data.length) return "Could not delete the season. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function withdrawTeam(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.from("season_withdrawals").insert({
    season_id: String(formData.get("season_id") ?? ""),
    team_id: String(formData.get("team_id") ?? ""),
  });
  if (error) return "Could not withdraw the team. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function restoreTeam(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("season_withdrawals")
    .delete()
    .eq("season_id", String(formData.get("season_id") ?? ""))
    .eq("team_id", String(formData.get("team_id") ?? ""))
    .select("team_id");
  if (error || !data.length) return "Could not restore the team. Try again.";

  revalidatePath("/", "layout");
  return "";
}