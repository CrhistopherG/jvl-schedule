import Link from "next/link";
import { redirect } from "next/navigation";
import { createRound } from "@/app/admin/rounds/actions";
import ActionForm from "@/components/ActionForm";
import CreateTeamForm from "@/components/CreateTeamForm";
import LocalTime from "@/components/LocalTime";
import RoundFields from "@/components/RoundFields";
import SeasonManager from "@/components/SeasonManager";
import TeamLogo from "@/components/TeamLogo";
import { ROUND_COLUMNS, type Round } from "@/lib/matches";
import { SEASON_COLUMNS, type Season } from "@/lib/seasons";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [
    { data: rounds },
    { data: matches },
    { data: teams },
    { data: seasons },
  ] = await Promise.all([
    supabase
      .from("rounds")
      .select(ROUND_COLUMNS)
      .order("starts_at", { ascending: false })
      .overrideTypes<Round[], { merge: false }>(),
    supabase.from("matches").select("round_id, scheduled_at"),
    supabase.from("teams").select("id, name, logo_path").order("name"),
    supabase
      .from("seasons")
      .select(SEASON_COLUMNS)
      .order("created_at", { ascending: false })
      .overrideTypes<Season[], { merge: false }>(),
  ]);
  const seasonNames = new Map(
    seasons?.map((season) => [season.id, season.name]),
  );

  return (
    <div className="flex flex-col gap-10">
      <SeasonManager
        seasons={seasons ?? []}
        usedSeasons={new Set(rounds?.map((round) => round.season_id))}
      />

      <section className="flex flex-col gap-3">
        <h2 className="page-title">Rounds</h2>
        <details className="card">
          <summary className="cursor-pointer font-medium list-none [&::-webkit-details-marker]:hidden">
            {" "}
            + New round
          </summary>
          <ActionForm
            action={createRound}
            className="mt-4 grid gap-4 sm:grid-cols-2"
          >
            <RoundFields />
            <button className="btn self-end justify-self-start">
              Create round
            </button>
          </ActionForm>
        </details>

        <ul className="flex flex-col gap-3">
          {rounds?.map((round) => {
            const roundMatches =
              matches?.filter((match) => match.round_id === round.id) ?? [];
            const scheduled = roundMatches.filter(
              (match) => match.scheduled_at,
            ).length;

            return (
              <li key={round.id}>
                <Link
                  href={`/admin/rounds/${round.id}`}
                  className="card flex flex-wrap items-center justify-between gap-2 transition hover:border-zinc-400 dark:hover:border-zinc-600"
                >
                  <div>
                    <p className="font-medium">{round.name}</p>
                    <p className="muted">
                      {seasonNames.get(round.season_id)} ·{" "}
                      <LocalTime value={round.starts_at} format="date" /> –{" "}
                      <LocalTime value={round.ends_at} format="date" /> ·
                      Deadline: <LocalTime value={round.deadline} />
                    </p>
                  </div>
                  <span className="badge bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    {scheduled}/{roundMatches.length} scheduled
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Link
        href="/admin/staff"
        className="card flex items-center justify-between gap-3 font-medium transition hover:border-zinc-400 dark:hover:border-zinc-600"
      >
        Officials and media
        <span className="muted">Manage roles →</span>
      </Link>

      <section>
        <h2 className="page-title">Teams ({teams?.length ?? 0})</h2>
        <CreateTeamForm />
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams?.map((team) => (
            <li key={team.id}>
              <Link
                href={`/admin/teams/${team.id}`}
                className="card flex items-center gap-3 font-medium transition hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <TeamLogo name={team.name} path={team.logo_path} />
                {team.name}
              </Link>
            </li>
          ))}
        </ul>
        <p className="muted">
          {teams?.length === 0 && "No teams created yet."}
        </p>
      </section>
    </div>
  );
}
