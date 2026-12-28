"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function saveCutoffs(_prev: string, formData: FormData) {
  const qualified = Number(formData.get("qualified_until") || NaN);
  const playIn = Number(formData.get("play_in_until") || NaN);

  if (
    !Number.isInteger(qualified) ||
    !Number.isInteger(playIn) ||
    qualified < 0 ||
    playIn > 100
  ) {
    return "Use whole numbers from 0 to 100.";
  }
  if (playIn < qualified) {
    return "The play-in cutoff can't be lower than the qualified cutoff.";
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .update({ qualified_until: qualified, play_in_until: playIn })
    .eq("id", String(formData.get("season_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not save the cutoffs. Try again.";

  revalidatePath("/standings");
  return "Cutoffs saved.";
}