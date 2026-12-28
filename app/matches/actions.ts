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
