"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Lee y valida los datos de una jornada
function readRound(formData: FormData) {
  const round = {
    name: String(formData.get("name") ?? "").trim(),
    starts_at: String(formData.get("starts_at") ?? ""),
    ends_at: String(formData.get("ends_at") ?? ""),
    deadline: String(formData.get("deadline") ?? ""),
  };

  if (!round.name || !round.starts_at || !round.ends_at || !round.deadline) {
    return { error: "Fill in all the fields." };
  }
  if (new Date(round.ends_at) <= new Date(round.starts_at)) {
    return { error: "The end must be after the start." };
  }
  return { round };
}

export async function createRound(_prev: string, formData: FormData) {
  const { round, error: invalid } = readRound(formData);
  if (!round) return invalid;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rounds")
    .insert(round)
    .select("id")
    .single();
  if (error) return "Could not create the round. Try again.";

  revalidatePath("/", "layout");
  redirect(`/admin/rounds/${data.id}`);
}

export async function updateRound(_prev: string, formData: FormData) {
  const { round, error: invalid } = readRound(formData);
  if (!round) return invalid;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rounds")
    .update(round)
    .eq("id", String(formData.get("round_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not save the round. Try again.";

  revalidatePath("/", "layout");
  return "Changes saved.";
}

export async function deleteRound(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rounds")
    .delete()
    .eq("id", String(formData.get("round_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not delete the round. Try again.";

  revalidatePath("/", "layout");
  redirect("/admin");
}

export async function createMatch(_prev: string, formData: FormData) {
  const home = String(formData.get("home_team_id") ?? "");
  const away = String(formData.get("away_team_id") ?? "");
  if (!home || !away) return "Choose both teams.";
  if (home === away) return "A team cannot play against itself.";

  const supabase = await createClient();
  const { error } = await supabase.from("matches").insert({
    round_id: String(formData.get("round_id") ?? ""),
    home_team_id: home,
    away_team_id: away,
  });
  if (error?.code === "23505") return "This match already exists.";
  if (error) return "Could not create the match. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function deleteMatch(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .delete()
    .eq("id", String(formData.get("match_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not delete the match. Try again.";

  revalidatePath("/", "layout");
  return "";
}

// Pone la hora del partido, o la quita si llega vacía
export async function scheduleMatch(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matches")
    .update({ scheduled_at: String(formData.get("scheduled_at") ?? "") || null })
    .eq("id", String(formData.get("match_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not change the time. Try again.";

  revalidatePath("/", "layout");
  return "Time updated.";
}