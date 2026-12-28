"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ERRORS: Record<string, string> = {
  not_allowed: "You don't have permission to do this.",
  match_closed: "This match already started or has no time.",
  own_team: "You can't officiate your own team's matches.",
  already_joined: "You are already signed up for this match.",
  staff_full: "This match already has 2 people in that role.",
};

async function callStaff(name: string, params: Record<string, unknown>) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(name, params);
  if (error) {
    const code = Object.keys(ERRORS).find((key) => error.message.includes(key));
    return code ? ERRORS[code] : "Could not save the change. Try again.";
  }

  revalidatePath("/", "layout");
  return "";
}

export async function joinMatch(_prev: string, formData: FormData) {
  return callStaff("join_match_staff", {
    target_match: String(formData.get("match_id") ?? ""),
    staff_role: String(formData.get("role") ?? ""),
  });
}

export async function leaveMatch(_prev: string, formData: FormData) {
  return callStaff("leave_match_staff", {
    target_match: String(formData.get("match_id") ?? ""),
    target_profile: String(formData.get("profile_id") ?? ""),
  });
}

export async function setStaffRoles(_prev: string, formData: FormData) {
  const profile = String(formData.get("profile_id") ?? "");
  if (!profile) return "Choose a person.";

  const error = await callStaff("set_staff_roles", {
    target_profile: profile,
    official: formData.get("official") === "on",
    media: formData.get("media") === "on",
  });
  return error || "Roles saved.";
}