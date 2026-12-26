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