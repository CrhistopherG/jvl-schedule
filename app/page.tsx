import Image from "next/image";
import Link from "next/link";
import HomePage from "@/components/HomePage";
import JoinTeamForm from "@/components/JoinTeamForm";
import LocalTime from "@/components/LocalTime";
import MatchStatus from "@/components/MatchStatus";
import TeamLogo from "@/components/TeamLogo";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  type Match,
  type Round,
} from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) return <HomePage error={Boolean(error)} />;

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!membership) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
        <Image src="/jvl-logo.png" alt="" width={80} height={80} />
        <h1 className="page-title">You&apos;re not on a team yet</h1>
        <p className="muted">
          Ask your captain for the invite link and open it, or paste the code
          here.
        </p>
        <JoinTeamForm />
      </div>
    );
  }

  const teamId = membership.team_id;
  const [
    { data: matches },
    { data: rounds },
    { data: teams },
    { data: marked },
  ] = await Promise.all([
    supabase
      .from("matches")
      .select(MATCH_COLUMNS)
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .overrideTypes<Match[], { merge: false }>(),
    supabase
      .from("rounds")
      .select(ROUND_COLUMNS)
      .order("starts_at", { ascending: false })
      .overrideTypes<Round[], { merge: false }>(),
    supabase.from("teams").select("id, name, logo_path"),
    supabase.rpc("my_marked_matches"),
  ]);

  const teamById = new Map(teams?.map((team) => [team.id, team]));
  const team = teamById.get(teamId);
  const markedIds = new Set(marked as string[] | null);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-center gap-4">
        <TeamLogo name={team?.name ?? ""} path={team?.logo_path} size={64} />
        <div>
          <p className="muted">Your matches by round</p>
          <h1 className="page-title">{team?.name}</h1>
        </div>
      </div>

      {!matches?.length && (
        <p className="card muted">
          There are no matches assigned to your team yet.
        </p>
      )}

      {rounds?.map((round) => {
        const roundMatches =
          matches?.filter((match) => match.round_id === round.id) ?? [];
        if (roundMatches.length === 0) return null;

        return (
          <section key={round.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 className="section-title">{round.name}</h2>
              <span className="badge bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                Schedule before <LocalTime value={round.deadline} />
              </span>
              <Link
                href={`/rounds/${round.id}/export`}
                className="ml-auto muted hover:underline"
              >
                Export image
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {roundMatches.map((match) => {
                const rival = teamById.get(
                  match.home_team_id === teamId
                    ? match.away_team_id
                    : match.home_team_id,
                );
                const isMarked = markedIds.has(match.id);

                return (
                  <Link
                    key={match.id}
                    href={`/matches/${match.id}`}
                    className="card flex flex-col gap-3 transition hover:border-zinc-400 dark:hover:border-zinc-600"
                  >
                    <p className="flex items-center gap-2.5 text-lg font-semibold">
                      <span className="text-zinc-400">vs</span>
                      <TeamLogo
                        name={rival?.name ?? ""}
                        path={rival?.logo_path}
                        size={32}
                      />
                      {rival?.name}
                      <span aria-hidden className="ml-auto text-zinc-400">
                        →
                      </span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <MatchStatus match={match} round={round} />
                      {!match.scheduled_at && (
                        <span
                          className={`badge ${
                            isMarked
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {isMarked
                            ? "✓ You've marked your availability"
                            : "Your availability is missing"}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
