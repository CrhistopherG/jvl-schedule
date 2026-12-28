import { redirect } from "next/navigation";
import GamesCalendar, { type Game } from "@/components/GamesCalendar";
import SeasonSelect from "@/components/SeasonSelect";
import {
  MATCH_COLUMNS,
  MATCH_LENGTH,
  ROUND_COLUMNS,
  currentTime,
  matchState,
  type Match,
  type Round,
} from "@/lib/matches";
import { SEASON_COLUMNS, pickSeason, type Season } from "@/lib/seasons";
import { createClient } from "@/lib/supabase/server";

export default async function LeagueSchedulePage({
  searchParams,
}: PageProps<"/league-schedule">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const [
    { data: matches },
    { data: allRounds },
    { data: teams },
    { data: seasons },
  ] = await Promise.all([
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
    supabase
      .from("seasons")
      .select(SEASON_COLUMNS)
      .order("created_at", { ascending: false })
      .overrideTypes<Season[], { merge: false }>(),
  ]);
  const season = pickSeason(seasons ?? [], (await searchParams).season);
  if (!matches || !allRounds || !teams || !seasons || !season) {
    return <p className="card muted">Could not load the games. Try again.</p>;
  }

  const now = await currentTime();
  const rounds = allRounds.filter((round) => round.season_id === season.id);
  const roundById = new Map(rounds.map((round) => [round.id, round]));
  const teamById = new Map(teams.map((team) => [team.id, team]));

  const games: Game[] = matches.flatMap((match) => {
    const round = roundById.get(match.round_id);
    const home = teamById.get(match.home_team_id);
    const away = teamById.get(match.away_team_id);
    if (!round || !home || !away) return [];

    const isPlayed =
      !match.result &&
      match.scheduled_at !== null &&
      now > new Date(match.scheduled_at).getTime() + MATCH_LENGTH;

    return {
      id: match.id,
      round,
      home,
      away,
      scheduledAt: match.scheduled_at,
      result: match.result,
      isFeatured: match.is_featured,
      state: isPlayed ? "played" : matchState(match, round),
    };
  });

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="page-title">League Schedule</h1>
        <p className="muted">All the matches in the league.</p>
      </div>
      <SeasonSelect seasons={seasons} selected={season.id} />
      <GamesCalendar
        key={season.id}
        games={games}
        rounds={rounds}
        teams={teams}
      />
    </div>
  );
}
