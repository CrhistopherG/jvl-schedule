import { createClient } from "@/lib/supabase/server";

export type TeamRole = "captain" | "vice_captain" | "court_captain" | "player";

export type Player = { id: string; name: string; role: TeamRole };

export const ROLE_LABELS: Record<TeamRole, string> = {
  captain: "Captain",
  vice_captain: "Vice Captain",
  court_captain: "Court Captain",
  player: "Player",
};

const ROLE_ORDER = Object.keys(ROLE_LABELS);

export const canSchedule = (role: TeamRole) => role !== "player";

export async function getPlayers(teamId: string): Promise<Player[]> {
  const supabase = await createClient();
  const { data: members } = await supabase
    .from("team_members")
    .select("profile_id, role")
    .eq("team_id", teamId)
    .overrideTypes<{ profile_id: string; role: TeamRole }[], { merge: false }>();
  if (!members?.length) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in(
      "id",
      members.map((member) => member.profile_id),
    );

  const roleById = new Map(
    members.map((member) => [member.profile_id, member.role]),
  );

  return (profiles ?? [])
    .map((profile) => ({
      id: String(profile.id),
      name: String(profile.display_name ?? profile.username),
      role: roleById.get(profile.id) ?? "player",
    }))
    .sort(
      (a, b) =>
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
        a.name.localeCompare(b.name),
    );
}