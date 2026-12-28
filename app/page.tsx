import Link from "next/link";
import HomePage from "@/components/HomePage";
import LocalTime from "@/components/LocalTime";
import NoTeam from "@/components/NoTeam";
import TeamLogo from "@/components/TeamLogo";
import {
  MATCH_COLUMNS,
  MATCH_LENGTH,
  ROUND_COLUMNS,
  currentTime,
  type Match,
  type Round,
} from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";
import { canSchedule } from "@/lib/teams";

type Team = { id: string; name: string; logo_path: string | null };

const toTime = (value: string) => new Date(value).getTime();

function timeUntil(value: string, now: number) {
  const hours = Math.floor((toTime(value) - now) / (60 * 60 * 1000));
  if (hours < 0) return "Playing now";
  if (hours < 1) return "In less than 1 hour";
  if (hours < 24) return `In ${hours} ${hours === 1 ? "hour" : "hours"}`;
  const days = Math.floor(hours / 24);
  return `In ${days} ${days === 1 ? "day" : "days"}`;
}

function NextMatchTeam({ team }: { team?: Team }) {
  return (
    <span className="flex min-w-0 flex-col items-center gap-2 text-center">
      <TeamLogo name={team?.name ?? "?"} path={team?.logo_path} size={64} />
      <span className="line-clamp-2 max-w-full font-semibold break-words sm:text-lg">
        {team?.name}
      </span>
    </span>
  );
}
function LeagueTeam({ team }: { team?: Team }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TeamLogo name={team?.name ?? "?"} path={team?.logo_path} size={32} />
      <span className="min-w-0 break-words">{team?.name}</span>
    </span>
  );
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) return <HomePage error={Boolean(error)} />;

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id, role")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!membership) return <NoTeam />;

  const [
    { data: matches },
    { data: rounds },
    { data: teams },
    { data: marked },
  ] = await Promise.all([
    supabase
      .from("matches")
      .select(MATCH_COLUMNS)
      .overrideTypes<Match[], { merge: false }>(),
    supabase
      .from("rounds")
      .select(ROUND_COLUMNS)
      .order("deadline")
      .overrideTypes<Round[], { merge: false }>(),
    supabase.from("teams").select("id, name, logo_path"),
    supabase.rpc("my_marked_matches"),
  ]);
  if (!matches || !rounds || !teams) {
    return (
      <p className="card muted">Could not load your matches. Try again.</p>
    );
  }

  const now = await currentTime();
  const teamId = membership.team_id;
  const isScheduler = canSchedule(membership.role);
  const teamById = new Map<string, Team>(teams.map((team) => [team.id, team]));
  const roundById = new Map(rounds.map((round) => [round.id, round]));
  const markedIds = new Set(marked as string[] | null);
  const team = teamById.get(teamId);

  const isMine = (match: Match) =>
    match.home_team_id === teamId || match.away_team_id === teamId;

  // Partidos con hora que todavía no terminan, del más próximo al más lejano
  const upcoming = matches
    .flatMap((match) =>
      !match.result &&
      match.scheduled_at &&
      toTime(match.scheduled_at) + MATCH_LENGTH > now
        ? { ...match, scheduled_at: match.scheduled_at }
        : [],
    )
    .sort((a, b) => toTime(a.scheduled_at) - toTime(b.scheduled_at));
  const nextMatch = upcoming.find(isMine);

  const waitingCount = matches.filter((match) => {
    const round = roundById.get(match.round_id);
    return (
      isMine(match) &&
      !match.scheduled_at &&
      !match.result &&
      round !== undefined &&
      toTime(round.deadline) >= now
    );
  }).length;

  const tasks = matches
    .flatMap((match) => {
      const round = roundById.get(match.round_id);
      if (!round || !isMine(match)) return [];
      if (match.scheduled_at || match.result) return [];
      if (toTime(round.deadline) < now) return [];

      const isHome = match.home_team_id === teamId;
      const rival = teamById.get(
        isHome ? match.away_team_id : match.home_team_id,
      );
      const myPick = isHome ? match.pick_home : match.pick_away;
      const rivalPick = isHome ? match.pick_away : match.pick_home;
      const mustAnswer =
        isScheduler &&
        rivalPick !== null &&
        rivalPick !== myPick &&
        toTime(rivalPick) > now;

      if (!mustAnswer && markedIds.has(match.id)) return [];
      return { id: match.id, round, rival, mustAnswer };
    })
    .sort((a, b) => toTime(a.round.deadline) - toTime(b.round.deadline));

  const currentRound = rounds.find((round) => toTime(round.deadline) >= now);
  const roundMatches = matches.filter(
    (match) => match.round_id === currentRound?.id,
  );
  const scheduledCount = roundMatches.filter(
    (match) => match.scheduled_at || match.result,
  ).length;

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <div className="flex items-center gap-4">
        <TeamLogo name={team?.name ?? "?"} path={team?.logo_path} size={56} />
        <div className="min-w-0">
          <p className="muted">Your team</p>
          <h1 className="page-title break-words">{team?.name}</h1>
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="section-title">Next match</h2>
        {nextMatch ? (
          <Link
            href={`/matches/${nextMatch.id}`}
            className="card flex flex-col items-center gap-5 transition hover:border-zinc-400 sm:py-8 dark:hover:border-zinc-600"
          >
            <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">
              {timeUntil(nextMatch.scheduled_at, now)}
            </span>
            <span className="grid w-full max-w-lg grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 sm:gap-6">
              <NextMatchTeam team={teamById.get(nextMatch.home_team_id)} />
              <span className="mt-5.5 text-sm font-semibold text-zinc-400">
                VS
              </span>
              <NextMatchTeam team={teamById.get(nextMatch.away_team_id)} />
            </span>
            <span className="flex flex-col items-center gap-1 text-center">
              <span className="font-semibold">
                <LocalTime value={nextMatch.scheduled_at} />
              </span>
              <span className="muted">
                {roundById.get(nextMatch.round_id)?.name}
              </span>
            </span>
          </Link>
        ) : (
          <p className="card muted">
            {waitingCount === 0
              ? "Your team has no upcoming matches."
              : `No match scheduled yet. ${
                  waitingCount === 1
                    ? "1 match is"
                    : `${waitingCount} matches are`
                } waiting for a schedule.`}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="section-title">Needs your attention</h2>
          <Link href="/matches" className="shrink-0 muted hover:underline">
            All my matches
          </Link>
        </div>
        {tasks.length === 0 ? (
          <p className="card muted">You&apos;re all caught up.</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {tasks.map((task) => (
              <li key={task.id} className="min-w-0">
                <Link
                  href={`/matches/${task.id}`}
                  className="card flex h-full items-center gap-3 p-4 transition hover:border-zinc-400 dark:hover:border-zinc-600"
                >
                  <TeamLogo
                    name={task.rival?.name ?? "?"}
                    path={task.rival?.logo_path}
                    size={40}
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate font-semibold">
                      vs {task.rival?.name}
                    </span>
                    <span className="text-sm text-amber-700 dark:text-amber-300">
                      {task.mustAnswer
                        ? "The other team picked a time"
                        : "Mark your availability"}
                    </span>
                    <span className="muted">
                      Due <LocalTime value={task.round.deadline} />
                    </span>
                  </span>
                  <span aria-hidden className="text-zinc-400">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {currentRound && roundMatches.length > 0 && (
        <section className="card flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="section-title">{currentRound.name}</h2>
            <p className="muted">
              Deadline: <LocalTime value={currentRound.deadline} />
            </p>
          </div>
          <div
            aria-hidden
            className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${(scheduledCount / roundMatches.length) * 100}%`,
              }}
            />
          </div>
          <p className="muted">
            {scheduledCount} of {roundMatches.length} matches scheduled
          </p>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="section-title">Coming up in the league</h2>
          <Link
            href="/league-schedule"
            className="shrink-0 muted hover:underline"
          >
            See all
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="card muted">No matches scheduled yet.</p>
        ) : (
          <ul className="card divide-y divide-zinc-200 py-1 dark:divide-zinc-800">
            {upcoming.slice(0, 5).map((match) => (
              <li key={match.id}>
                <Link
                  href={`/matches/${match.id}`}
                  className="flex flex-col gap-2 py-3 hover:underline sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="flex min-w-0 flex-col gap-2 font-medium sm:flex-row sm:items-center sm:gap-2.5">
                    <LeagueTeam team={teamById.get(match.home_team_id)} />
                    <span className="hidden text-sm text-zinc-400 sm:inline">
                      vs
                    </span>
                    <LeagueTeam team={teamById.get(match.away_team_id)} />
                  </span>
                  <span className="shrink-0 muted">
                    <LocalTime value={match.scheduled_at} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
