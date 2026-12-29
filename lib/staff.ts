import { MATCH_COLUMNS, MATCH_LENGTH, type Match } from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";

export type StaffRole = "official" | "media";

export const STAFF_LIMIT = 2;

export type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  streamUrl: string | null;
};

export type StaffViewer = {
  id: string;
  is_admin: boolean;
  is_official: boolean;
  is_media: boolean;
};

type Team = { id: string; name: string; logo_path: string | null };

export type StaffGame = {
  match: Match;
  home: Team;
  away: Team;
  staff: StaffMember[];
  isOwnTeam: boolean;
  overlaps: string[];
};

const startOf = (match: Match) => new Date(match.scheduled_at ?? 0).getTime();

export function isStaffOpen(match: Match, now: number) {
  return !match.result && match.scheduled_at !== null && startOf(match) > now;
}

export function canRecordScore(
  game: StaffGame,
  viewer: StaffViewer,
  now: number,
) {
  return (
    viewer.is_official &&
    !game.isOwnTeam &&
    !game.match.result &&
    startOf(game.match) <= now &&
    game.staff.some(
      (person) => person.id === viewer.id && person.role === "official",
    )
  );
}

export async function getStaffGames(userId: string) {
  const supabase = await createClient();
  const [
    { data: viewer },
    { data: member },
    { data: matches },
    { data: teams },
    { data: rows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, is_admin, is_official, is_media")
      .eq("id", userId)
      .maybeSingle<StaffViewer>(),
    supabase
      .from("team_members")
      .select("team_id")
      .eq("profile_id", userId)
      .maybeSingle<{ team_id: string }>(),
    supabase
      .from("matches")
      .select(MATCH_COLUMNS)
      .overrideTypes<Match[], { merge: false }>(),
    supabase
      .from("teams")
      .select("id, name, logo_path")
      .overrideTypes<Team[], { merge: false }>(),
    supabase
      .from("match_staff")
      .select("match_id, profile_id, role, stream_url")
      .order("created_at")
      .overrideTypes<
        {
          match_id: string;
          profile_id: string;
          role: StaffRole;
          stream_url: string | null;
        }[],
        { merge: false }
      >(),
  ]);
  if (!viewer || !matches || !teams || !rows) return null;

  const { data: profiles } = rows.length
    ? await supabase
        .from("profiles")
        .select("id, username, display_name")
        .in("id", [...new Set(rows.map((row) => row.profile_id))])
    : { data: [] };
  const nameById = new Map(
    profiles?.map((profile) => [
      String(profile.id),
      String(profile.display_name ?? profile.username),
    ]),
  );
  const teamById = new Map(teams.map((team) => [team.id, team]));

  const games: StaffGame[] = matches.flatMap((match) => {
    const home = teamById.get(match.home_team_id);
    const away = teamById.get(match.away_team_id);
    if (!match.scheduled_at || !home || !away) return [];

    return {
      match,
      home,
      away,
      staff: rows
        .filter((row) => row.match_id === match.id)
        .map((row) => ({
          id: row.profile_id,
          name: nameById.get(row.profile_id) ?? "Unknown",
          role: row.role,
          streamUrl: row.stream_url,
        })),
      isOwnTeam: member?.team_id === home.id || member?.team_id === away.id,
      overlaps: [],
    };
  });

  const busy = games.filter(
    (game) =>
      !game.match.result &&
      (game.isOwnTeam || game.staff.some((person) => person.id === userId)),
  );
  for (const game of games) {
    game.overlaps = busy
      .filter(
        (other) =>
          other !== game &&
          Math.abs(startOf(other.match) - startOf(game.match)) < MATCH_LENGTH,
      )
      .map((other) => `${other.home.name} vs ${other.away.name}`);
  }

  return {
    viewer,
    games: games.sort((a, b) => startOf(a.match) - startOf(b.match)),
  };
}