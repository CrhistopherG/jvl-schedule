import { createClient } from "@/lib/supabase/server";

export type Player = { id: string; name: string; isCaptain: boolean };

export async function getPlayers(teamId: string): Promise<Player[]> {
  const supabase = await createClient();
  const { data: members } = await supabase
    .from("team_members")
    .select("profile_id, role")
    .eq("team_id", teamId);
  if (!members?.length) return [];

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in(
      "id",
      members.map((member) => member.profile_id),
    );

  const captainId = members.find((m) => m.role === "captain")?.profile_id;

  return (profiles ?? [])
    .map((profile) => ({
      id: String(profile.id),
      name: String(profile.display_name ?? profile.username),
      isCaptain: profile.id === captainId,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}