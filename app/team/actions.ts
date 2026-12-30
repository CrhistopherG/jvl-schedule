"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LOGO_BUCKET } from "@/lib/logos";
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

export async function uploadLogo(formData: FormData) {
  const teamId = String(formData.get("team_id") ?? "");
  const file = formData.get("logo");
  if (!(file instanceof File) || file.type !== "image/png") {
    return "Choose a valid image.";
  }
  if (file.size > 512 * 1024) return "The image is too large.";

  const supabase = await createClient();
  const bucket = supabase.storage.from(LOGO_BUCKET);
  const path = `${teamId}/${Date.now()}.png`;

  const { error: uploadError } = await bucket.upload(path, file, {
    contentType: "image/png",
  });
  if (uploadError) return "Could not upload the logo. Try again.";

  const { data: oldPath, error } = await supabase.rpc("set_team_logo", {
    target_team: teamId,
    new_path: path,
  });
  if (error) {
    await bucket.remove([path]);
    return "Could not save the logo. Try again.";
  }
  if (oldPath) await bucket.remove([oldPath]);

  revalidatePath("/", "layout");
  return "Logo saved.";
}

export async function removeLogo(teamId: string) {
  const supabase = await createClient();
  const { data: oldPath, error } = await supabase.rpc("set_team_logo", {
    target_team: teamId,
    new_path: null,
  });
  if (error) return "Could not remove the logo. Try again.";
  if (oldPath) await supabase.storage.from(LOGO_BUCKET).remove([oldPath]);

  revalidatePath("/", "layout");
  return "Logo removed.";
}

export async function setTeamRole(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_team_role", {
    target_team: String(formData.get("team_id") ?? ""),
    target_player: String(formData.get("profile_id") ?? ""),
    new_role: String(formData.get("role") ?? ""),
  });
  if (error) return "Could not change the role. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function addGuest(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_guest", {
    target_team: String(formData.get("team_id") ?? ""),
    guest_name: String(formData.get("name") ?? ""),
  });
  if (error?.code === "23505") return "That name is already on the list.";
  if (error?.code === "23514") return "Use a name with 2 to 32 characters.";
  if (error?.message.includes("too_many_guests")) {
    return "This team already has 20 players without an account.";
  }
  if (error) return "Could not add this player. Try again.";

  revalidatePath("/", "layout");
  return "";
}

export async function replaceGuestLink(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("replace_guest_link", {
    target_guest: String(formData.get("guest_id") ?? ""),
  });
  if (error) return "Could not create a new link. Try again.";

  revalidatePath("/", "layout");
  return "New link ready to copy.";
}

export async function removeGuest(_prev: string, formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guest_players")
    .delete()
    .eq("id", String(formData.get("guest_id") ?? ""))
    .select("id");
  if (error || !data.length) return "Could not remove this player.";

  revalidatePath("/", "layout");
  return "";
}