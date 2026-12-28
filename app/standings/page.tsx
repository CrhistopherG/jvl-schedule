import { redirect } from "next/navigation";
import { saveCutoffs } from "@/app/standings/actions";
import ActionForm from "@/components/ActionForm";
import SeasonSelect from "@/components/SeasonSelect";
import StandingsTable from "@/components/StandingsTable";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  type Match,
  type Round,
} from "@/lib/matches";
import { SEASON_COLUMNS, pickSeason, type Season } from "@/lib/seasons";
import { buildStandings } from "@/lib/standings";
import { createClient } from "@/lib/supabase/server";

export default async function StandingsPage({
  searchParams,
}: PageProps<"/standings">) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const [
    { data: allMatches },
    { data: rounds },
    { data: teams },
    { data: seasons },
    { data: withdrawals },
    { data: isAdmin },
  ] = await Promise.all([
    supabase
      .from("matches")
      .select(MATCH_COLUMNS)
      .overrideTypes<Match[], { merge: false }>(),
    supabase
      .from("rounds")
      .select(ROUND_COLUMNS)
      .overrideTypes<Round[], { merge: false }>(),
    supabase.from("teams").select("id, name, logo_path"),
    supabase
      .from("seasons")
      .select(SEASON_COLUMNS)
      .order("created_at", { ascending: false })
      .overrideTypes<Season[], { merge: false }>(),
    supabase.from("season_withdrawals").select("season_id, team_id"),
    supabase.rpc("is_admin"),
  ]);
  const season = pickSeason(seasons ?? [], (await searchParams).season);
  if (!allMatches || !rounds || !teams || !seasons || !withdrawals || !season) {
    return (
      <p className="card muted">Could not load the standings. Try again.</p>
    );
  }

  const seasonRounds = new Set(
    rounds
      .filter((round) => round.season_id === season.id)
      .map((round) => round.id),
  );
  const matches = allMatches.filter((match) =>
    seasonRounds.has(match.round_id),
  );
  const playing = new Set(
    matches.flatMap((match) => [match.home_team_id, match.away_team_id]),
  );
  const withdrawn = new Set(
    withdrawals
      .filter((row) => row.season_id === season.id)
      .map((row) => row.team_id),
  );
  const seasonTeams = teams.filter((team) => playing.has(team.id));
  const activeTeams = seasonTeams.filter((team) => !withdrawn.has(team.id));
  const withdrawnNames = seasonTeams
    .filter((team) => withdrawn.has(team.id))
    .map((team) => team.name)
    .sort();

  const standings = buildStandings(activeTeams, matches, rounds);
  const hasResults = standings.some((team) => team.played > 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="page-title">Standings</h1>
        <p className="muted">
          Ties are broken by the point difference of each team&apos;s last
          match.
        </p>
      </div>

      <SeasonSelect seasons={seasons} selected={season.id} />

      {hasResults ? (
        <StandingsTable standings={standings} cutoffs={season} />
      ) : (
        <p className="card muted">
          The table will appear when the first result is recorded.
        </p>
      )}

      {withdrawnNames.length > 0 && (
        <p className="muted">
          Withdrawn: {withdrawnNames.join(", ")}. Their results still count for
          their opponents.
        </p>
      )}

      {isAdmin && (
        <section className="card flex flex-col gap-4">
          <h2 className="section-title">Cutoffs</h2>
          <ActionForm
            key={season.id}
            action={saveCutoffs}
            className="flex flex-wrap items-end gap-4"
          >
            <input type="hidden" name="season_id" value={season.id} />
            <label className="label">
              Last qualified position
              <input
                className="input"
                type="number"
                name="qualified_until"
                min={0}
                max={100}
                defaultValue={season.qualified_until}
                required
              />
            </label>
            <label className="label">
              Last play-in position
              <input
                className="input"
                type="number"
                name="play_in_until"
                min={0}
                max={100}
                defaultValue={season.play_in_until}
                required
              />
            </label>
            <button className="btn">Save cutoffs</button>
          </ActionForm>
        </section>
      )}
    </div>
  );
}