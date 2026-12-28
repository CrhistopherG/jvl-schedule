import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  createMatch,
  deleteMatch,
  deleteRound,
  scheduleMatch,
  updateRound,
} from "@/app/admin/rounds/actions";
import ActionForm from "@/components/ActionForm";
import DateTimeField from "@/components/DateTimeField";
import LocalTime from "@/components/LocalTime";
import MatchStatus from "@/components/MatchStatus";
import RoundFields from "@/components/RoundFields";
import TeamLogo from "@/components/TeamLogo";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  type Match,
  type Round,
} from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";

export default async function AdminRoundPage({
  params,
}: PageProps<"/admin/rounds/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [{ data: round }, { data: matchData }, { data: teamData }] =
    await Promise.all([
      supabase
        .from("rounds")
        .select(ROUND_COLUMNS)
        .eq("id", id)
        .maybeSingle<Round>(),
      supabase
        .from("matches")
        .select(MATCH_COLUMNS)
        .eq("round_id", id)
        .order("created_at")
        .overrideTypes<Match[], { merge: false }>(),
      supabase.from("teams").select("id, name, logo_path").order("name"),
    ]);
  if (!round) notFound();

  const matches = matchData ?? [];
  const teams = teamData ?? [];
  const teamById = new Map(teams.map((team) => [team.id, team]));
  const busy = new Set(
    matches.flatMap((match) => [match.home_team_id, match.away_team_id]),
  );
  const free = teams.filter((team) => !busy.has(team.id));
  const scheduled = matches.filter((match) => match.scheduled_at).length;

  const teamOptions = (
    <>
      <option value="">Choose a team</option>
      <optgroup label="No match in this round">
        {free.map((team) => (
          <option key={team.id} value={team.id}>
            {team.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="Already have a match">
        {teams
          .filter((team) => busy.has(team.id))
          .map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
      </optgroup>
    </>
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin" className="muted">
          ← Back to rounds
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="page-title">{round.name}</h1>
          <Link href={`/rounds/${round.id}/export`} className="btn-secondary">
            Export image
          </Link>
        </div>
        <p className="muted">
          <LocalTime value={round.starts_at} /> –{" "}
          <LocalTime value={round.ends_at} /> · Deadline:{" "}
          <LocalTime value={round.deadline} />
        </p>
      </div>

      <section className="card flex flex-col gap-4">
        <h2 className="section-title">New match</h2>
        <ActionForm
          key={matches.length}
          action={createMatch}
          className="flex flex-wrap items-center gap-2"
        >
          <input type="hidden" name="round_id" value={round.id} />
          <select
            name="home_team_id"
            aria-label="Home team"
            required
            className="input min-w-40 flex-1"
          >
            {teamOptions}
          </select>
          <span className="muted">vs</span>
          <select
            name="away_team_id"
            aria-label="Away team"
            required
            className="input min-w-40 flex-1"
          >
            {teamOptions}
          </select>
          <button className="btn">Create match</button>
        </ActionForm>
        <p className="muted">
          Teams without a match in this round: {free.length}
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">
          Matches ({scheduled}/{matches.length} scheduled)
        </h2>
        {matches.length === 0 && <p className="muted">No matches yet.</p>}
        {matches.map((match) => {
          const home = teamById.get(match.home_team_id);
          const away = teamById.get(match.away_team_id);

          return (
            <article key={match.id} className="card flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href={`/matches/${match.id}`}
                  className="flex flex-wrap items-center gap-2 font-medium hover:underline"
                >
                  <TeamLogo
                    name={home?.name ?? ""}
                    path={home?.logo_path}
                    size={28}
                  />
                  {home?.name}
                  <span className="muted">vs</span>
                  <TeamLogo
                    name={away?.name ?? ""}
                    path={away?.logo_path}
                    size={28}
                  />
                  {away?.name}
                </Link>
                <MatchStatus match={match} round={round} />
              </div>

              <details>
                <summary className="cursor-pointer muted list-none [&::-webkit-details-marker]:hidden">
                  + Admin options
                </summary>
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <ActionForm
                    action={scheduleMatch}
                    className="flex min-w-0 flex-wrap items-end gap-2"
                  >
                    <input type="hidden" name="match_id" value={match.id} />
                    <DateTimeField
                      key={match.scheduled_at}
                      name="scheduled_at"
                      label="Set time"
                      defaultValue={match.scheduled_at}
                    />
                    <button className="btn">Set</button>
                  </ActionForm>
                  {match.scheduled_at && (
                    <ActionForm
                      action={scheduleMatch}
                      confirm="Remove the scheduled time? The captains will have to agree again."
                    >
                      <input type="hidden" name="match_id" value={match.id} />
                      <button className="btn-danger">Unschedule</button>
                    </ActionForm>
                  )}
                  <ActionForm
                    action={deleteMatch}
                    confirm="Delete this match and its availability?"
                  >
                    <input type="hidden" name="match_id" value={match.id} />
                    <button className="btn-danger">Delete match</button>
                  </ActionForm>
                </div>
              </details>
            </article>
          );
        })}
      </section>

      <details className="card">
        <summary className="cursor-pointer font-medium list-none [&::-webkit-details-marker]:hidden">
          Edit round
        </summary>
        <ActionForm
          action={updateRound}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <input type="hidden" name="round_id" value={round.id} />
          <RoundFields round={round} />
          <button className="btn self-end justify-self-start">
            Save changes
          </button>
        </ActionForm>
        <ActionForm
          action={deleteRound}
          confirm="Delete this round and all its matches? This cannot be undone."
          className="mt-6"
        >
          <input type="hidden" name="round_id" value={round.id} />
          <button className="btn-danger">Delete round</button>
        </ActionForm>
      </details>
    </div>
  );
}
