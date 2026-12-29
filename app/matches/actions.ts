"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveAvailability(matchId: string, slots: string[]) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_availability", {
    target_match: matchId,
    slots,
  });

  if (error?.message.includes("availability_locked")) {
    return "You can't edit this match. It's already scheduled or the deadline has passed.";
  }
  if (error) return "Could not save your availability. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function pickSlot(matchId: string, slot: string | null) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("pick_slot", {
    target_match: matchId,
    target_slot: slot,
  });

  if (error?.message.includes("not_captain")) {
    return "Only captains, vice captains and court captains can do this.";
  }
  if (error?.message.includes("match_closed")) {
    return "This match is already scheduled or the deadline has passed.";
  }
  if (error?.message.includes("invalid_slot")) {
    return "That time has passed or is outside the round.";
  }
  if (error) return "Could not save your choice. Try again.";

  revalidatePath("/", "layout");
  return "";
}

async function callResult(
  name: "save_result" | "save_forfeit" | "delete_result",
  params: Record<string, unknown>,
  success: string,
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(name, params);

  if (error?.message.includes("not_allowed")) {
    return "You can't change the result of this match.";
  }
  if (error?.message.includes("result_exists")) {
    return "This match already has a result. Ask an admin to correct it.";
  }
  if (error?.message.includes("match_not_started")) {
    return "This match hasn't started yet.";
  }
  if (error?.message.includes("invalid_score")) {
    return "Check the score. Sets go to 25, win by 2, and the match ends when a team wins 2 sets.";
  }
  if (error) return "Could not save the result. Try again.";

  revalidatePath("/", "layout");
  return success;
}

export async function saveResult(_prev: string, formData: FormData) {
  const home: number[] = [];
  const away: number[] = [];

  for (const set of [1, 2, 3]) {
    const homeScore = String(formData.get(`home_${set}`) ?? "");
    const awayScore = String(formData.get(`away_${set}`) ?? "");
    if (!homeScore && !awayScore) continue;
    if (!homeScore || !awayScore) return `Fill in both scores of set ${set}.`;
    home.push(Number(homeScore));
    away.push(Number(awayScore));
  }

  return callResult(
    "save_result",
    {
      target_match: String(formData.get("match_id") ?? ""),
      home_scores: home,
      away_scores: away,
    },
    "Score saved.",
  );
}

export async function saveForfeit(_prev: string, formData: FormData) {
  return callResult(
    "save_forfeit",
    {
      target_match: String(formData.get("match_id") ?? ""),
      absent: String(formData.get("absent") ?? ""),
    },
    "Forfeit saved.",
  );
}

export async function deleteResult(_prev: string, formData: FormData) {
  return callResult(
    "delete_result",
    { target_match: String(formData.get("match_id") ?? "") },
    "Result deleted.",
  );
}
