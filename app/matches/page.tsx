import Link from "next/link";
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
import { redirect } from "next/navigation";
import NoTeam from "@/components/NoTeam";
import { revalidatePath } from "next/cache";

export default async function MatchesPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) redirect("/");

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!membership) return <NoTeam />;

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
async function callResult(
  name: "save_result" | "save_forfeit" | "delete_result",
  params: Record<string, unknown>,
  success: string,
) {
  const supabase = await createClient();
  const { error } = await supabase.rpc(name, params);

  if (error?.message.includes("not_allowed")) {
    return "You can't change the result of this match.";
  }
  if (error?.message.includes("match_not_started")) {
    return "This match hasn't started yet.";
  }
  if (error?.message.includes("invalid_score")) {
    return "Check the score. Sets go to 25, win by 2, and the match ends when a team wins 2 sets.";
  }
  if (error) return "Could not save the result. Try again.";

  revalidatePath("/", "layout");
  return success;
}

export async function saveResult(_prev: string, formData: FormData) {
  const home: number[] = [];
  const away: number[] = [];

  for (const set of [1, 2, 3]) {
    const homeScore = String(formData.get(`home_${set}`) ?? "");
    const awayScore = String(formData.get(`away_${set}`) ?? "");
    if (!homeScore && !awayScore) continue;
    if (!homeScore || !awayScore) return `Fill in both scores of set ${set}.`;
    home.push(Number(homeScore));
    away.push(Number(awayScore));
  }

  return callResult(
    "save_result",
    {
      target_match: String(formData.get("match_id") ?? ""),
      home_scores: home,
      away_scores: away,
    },
    "Score saved.",
  );
}

export async function saveForfeit(_prev: string, formData: FormData) {
  return callResult(
    "save_forfeit",
    {
      target_match: String(formData.get("match_id") ?? ""),
      absent: String(formData.get("absent") ?? ""),
    },
    "Forfeit saved.",
  );
}

export async function deleteResult(_prev: string, formData: FormData) {
  return callResult(
    "delete_result",
    { target_match: String(formData.get("match_id") ?? "") },
    "Result deleted.",
  );
}
