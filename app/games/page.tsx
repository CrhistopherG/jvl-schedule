import { redirect } from "next/navigation";
import GamesCalendar, { type Game } from "@/components/GamesCalendar";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  currentTime,
  matchState,
  type Match,
  type Round,
} from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";

// Un partido sigue en "Upcoming" durante su primera hora
const MATCH_LENGTH = 60 * 60 * 1000;

export default async function GamesPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const [{ data: matches }, { data: rounds }, { data: teams }] =
    await Promise.all([
      supabase
        .from("matches")
        .select(MATCH_COLUMNS)
        .overrideTypes<Match[], { merge: false }>(),
      supabase
        .from("rounds")
        .select(ROUND_COLUMNS)
        .order("starts_at", { ascending: false })
        .overrideTypes<Round[], { merge: false }>(),
      supabase.from("teams").select("id, name, logo_path").order("name"),
    ]);
  if (!matches || !rounds || !teams) {
    return <p className="card muted">Could not load the games. Try again.</p>;
  }

  const now = await currentTime();
  const roundById = new Map(rounds.map((round) => [round.id, round]));
  const teamById = new Map(teams.map((team) => [team.id, team]));

  // Junta cada partido con su jornada y sus equipos
  const games: Game[] = matches.flatMap((match) => {
    const round = roundById.get(match.round_id);
    const home = teamById.get(match.home_team_id);
    const away = teamById.get(match.away_team_id);
    if (!round || !home || !away) return [];

    const isPlayed =
      match.scheduled_at !== null &&
      now > new Date(match.scheduled_at).getTime() + MATCH_LENGTH;

    return {
      id: match.id,
      round,
      home,
      away,
      scheduledAt: match.scheduled_at,
      state: isPlayed ? "played" : matchState(match, round),
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="page-title">Games</h1>
        <p className="muted">All the matches in the league.</p>
      </div>
      <GamesCalendar games={games} rounds={rounds} teams={teams} />
    </div>
  );
}