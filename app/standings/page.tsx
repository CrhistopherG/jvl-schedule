import { redirect } from "next/navigation";
import { saveCutoffs } from "@/app/standings/actions";
import ActionForm from "@/components/ActionForm";
import StandingsTable from "@/components/StandingsTable";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  type Match,
  type Round,
} from "@/lib/matches";
import { buildStandings, type Cutoffs } from "@/lib/standings";
import { createClient } from "@/lib/supabase/server";

export default async function StandingsPage() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const [
    { data: matches },
    { data: rounds },
    { data: teams },
    { data: cutoffs },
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
      .from("standings_settings")
      .select("qualified_until, play_in_until")
      .single<Cutoffs>(),
    supabase.rpc("is_admin"),
  ]);
  if (!matches || !rounds || !teams || !cutoffs) {
    return (
      <p className="card muted">Could not load the standings. Try again.</p>
    );
  }

  const standings = buildStandings(teams, matches, rounds);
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

      {hasResults ? (
        <StandingsTable standings={standings} cutoffs={cutoffs} />
      ) : (
        <p className="card muted">
          The table will appear when the first result is recorded.
        </p>
      )}

      {isAdmin && (
        <section className="card flex flex-col gap-4">
          <h2 className="section-title">Cutoffs</h2>
          <ActionForm
            action={saveCutoffs}
            className="flex flex-wrap items-end gap-4"
          >
            <label className="label">
              Last qualified position
              <input
                className="input"
                type="number"
                name="qualified_until"
                min={0}
                max={100}
                defaultValue={cutoffs.qualified_until}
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
                defaultValue={cutoffs.play_in_until}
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