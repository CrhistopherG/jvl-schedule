"use server";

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

  revalidatePath("/admin");
  return "Team created.";
}