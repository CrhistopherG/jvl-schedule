import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AvailabilityGrid from "@/components/AvailabilityGrid";
import LocalTime from "@/components/LocalTime";
import MatchStaff from "@/components/MatchStaff";
import MatchStatus from "@/components/MatchStatus";
import SchedulePanel from "@/components/SchedulePanel";
import TeamLogo from "@/components/TeamLogo";
import {
  findValidSlots,
  listSlots,
  pickSuggestions,
  type SlotPlayers,
} from "@/lib/availability";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  currentTime,
  type Match,
  type Round,
} from "@/lib/matches";
import { canRecordScore, getStaffGames, isStaffOpen } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";
import { canSchedule, getPlayers } from "@/lib/teams";
import MatchResult from "@/components/MatchResult";
import ResultForm from "@/components/ResultForm";
import FeaturedMatch from "@/components/FeaturedMatch";
import StreamLinks from "@/components/StreamLinks";

type Availability = { profile_id: string; slots: string[] };
type GuestAvailability = { guest_id: string; slots: string[] };

export default async function MatchPage({
  params,
}: PageProps<"/matches/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) redirect("/");

  const { data: match } = await supabase
    .from("matches")
    .select(MATCH_COLUMNS)
    .eq("id", id)
    .maybeSingle<Match>();
  if (!match) notFound();

  const [
    { data: round },
    { data: teams },
    { data: isAdmin },
    { data: availability },
    { data: guests },
    { data: guestAvailability },
    homePlayers,
    awayPlayers,
    staffData,
  ] = await Promise.all([
    supabase
      .from("rounds")
      .select(ROUND_COLUMNS)
      .eq("id", match.round_id)
      .maybeSingle<Round>(),
    supabase
      .from("teams")
      .select("id, name, logo_path")
      .in("id", [match.home_team_id, match.away_team_id]),
    supabase.rpc("is_admin"),
    supabase.rpc("match_availability", { target_match: id }),
    supabase
      .from("guest_players")
      .select("id, team_id, name")
      .in("team_id", [match.home_team_id, match.away_team_id])
      .order("name"),
    supabase.rpc("guest_match_availability", { target_match: id }),
    getPlayers(match.home_team_id),
    getPlayers(match.away_team_id),
    getStaffGames(userId),
  ]);
  const home = teams?.find((team) => team.id === match.home_team_id);
  const away = teams?.find((team) => team.id === match.away_team_id);
  if (!round || !home || !away) notFound();

  const now = await currentTime();
  const staffGame = staffData?.games.find((game) => game.match.id === id);
  const canRecord =
    isAdmin ||
    (staffData &&
      staffGame &&
      canRecordScore(staffGame, staffData.viewer, now));
  const isPlayer = [...homePlayers, ...awayPlayers].some(
    (player) => player.id === userId,
  );
  const isOpen =
    !match.result &&
    !match.scheduled_at &&
    now <= new Date(round.deadline).getTime();

  const slots = listSlots(round.starts_at, round.ends_at);
  const slotsByPlayer = new Map(
    [
      ...((availability as Availability[] | null) ?? []),
      ...((guestAvailability as GuestAvailability[] | null) ?? []).map(
        ({ guest_id, slots }) => ({ profile_id: guest_id, slots }),
      ),
    ].map((row) => [
      row.profile_id,
      row.slots.map((slot) => new Date(slot).toISOString()),
    ]),
  );
  const withGuests = (team: typeof homePlayers, teamId: string) => [
    ...team.map(({ id, name }) => ({ id, name })),
    ...(guests ?? [])
      .filter((guest) => guest.team_id === teamId)
      .map((guest) => ({
        id: String(guest.id),
        name: `${guest.name} (no account)`,
      })),
  ];
  const homeRoster = withGuests(homePlayers, home.id);
  const awayRoster = withGuests(awayPlayers, away.id);
  const players: SlotPlayers = {};
  for (const [side, team] of [
    ["home", homeRoster],
    ["away", awayRoster],
  ] as const) {
    for (const player of team) {
      for (const slot of slotsByPlayer.get(player.id) ?? []) {
        players[slot] ??= { home: [], away: [] };
        players[slot][side].push(player.name);
      }
    }
  }
  const validSlots = new Set(slots);
  const mine = (slotsByPlayer.get(userId) ?? []).filter((slot) =>
    validSlots.has(slot),
  );
  const homeMarked = homeRoster.filter((p) => slotsByPlayer.has(p.id)).length;
  const awayMarked = awayRoster.filter((p) => slotsByPlayer.has(p.id)).length;

  const valid = findValidSlots(players, now).filter(({ slot }) =>
    validSlots.has(slot),
  );
  const isScheduler = (team: typeof homePlayers) =>
    team.some((player) => player.id === userId && canSchedule(player.role));
  const mySide = isScheduler(homePlayers)
    ? "home"
    : isScheduler(awayPlayers)
      ? "away"
      : null;

  const futurePick = (pick: string | null) =>
    pick && new Date(pick).getTime() >= now
      ? new Date(pick).toISOString()
      : null;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Link
          href={
            isPlayer
              ? "/matches"
              : isAdmin
                ? `/admin/rounds/${round.id}`
                : "/league-schedule"
          }
          className="muted"
        >
          ← {round.name}
        </Link>
        <div className="card flex flex-col gap-5">
          <h1 className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-lg font-bold tracking-tight sm:gap-6 sm:text-2xl">
            <span className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:justify-end sm:gap-3 sm:text-left">
              <TeamLogo name={home.name} path={home.logo_path} size={56} />
              <span className="max-w-full min-w-0 wrap-break-word">
                {home.name}
              </span>
            </span>
            <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs tracking-wider text-zinc-500 uppercase dark:bg-zinc-800 dark:text-zinc-400">
              vs
            </span>
            <span className="flex min-w-0 flex-col items-center gap-2 text-center sm:flex-row sm:gap-3 sm:text-left">
              <TeamLogo name={away.name} path={away.logo_path} size={56} />
              <span className="max-w-full min-w-0 wrap-break-word">
                {away.name}
              </span>
            </span>
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-4 text-center muted dark:border-zinc-800">
            <MatchStatus match={match} round={round} />
            <FeaturedMatch
              matchId={match.id}
              isFeatured={match.is_featured}
              canEdit={Boolean(isAdmin || staffData?.viewer.is_official)}
            />
            <span>
              Window: <LocalTime value={round.starts_at} /> –{" "}
              <LocalTime value={round.ends_at} />
            </span>
            <span>
              Deadline: <LocalTime value={round.deadline} />
            </span>
          </div>
        </div>
      </div>

      {match.result && (
        <MatchResult
          result={match.result}
          homeName={home.name}
          awayName={away.name}
          playedAt={match.scheduled_at}
        />
      )}
      {canRecord && (
        <ResultForm
          matchId={match.id}
          homeName={home.name}
          awayName={away.name}
          result={match.result}
          hasStarted={
            match.scheduled_at !== null &&
            new Date(match.scheduled_at).getTime() <= now
          }
        />
      )}

      {match.scheduled_at && !match.result && (
        <section className="card border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950">
          <p className="text-sm text-emerald-700 dark:text-emerald-200">
            Match scheduled for
          </p>
          <p className="mt-1 text-lg font-bold sm:text-2xl">
            <LocalTime value={match.scheduled_at} />
          </p>
        </section>
      )}

      {staffGame && (
        <StreamLinks
          staff={staffGame.staff}
          isFinished={match.result !== null}
        />
      )}

      {staffData && staffGame && (
        <section className="card flex flex-col gap-4">
          <h2 className="section-title">Officials and media</h2>
          <MatchStaff
            game={staffGame}
            viewer={staffData.viewer}
            isOpen={isStaffOpen(match, now)}
          />
        </section>
      )}

      {(isPlayer || isAdmin) && !match.scheduled_at && !match.result && (
        <section className="card flex flex-col gap-4">
          <h2 className="section-title">Suggested times</h2>
          <SchedulePanel
            matchId={match.id}
            homeName={home.name}
            awayName={away.name}
            suggestions={pickSuggestions(valid)}
            valid={valid}
            pickHome={futurePick(match.pick_home)}
            pickAway={futurePick(match.pick_away)}
            mySide={isOpen ? mySide : null}
          />
        </section>
      )}

      {isPlayer || isAdmin ? (
        <section className="card flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="section-title">Availability</h2>
            <p className="muted">
              Marked: {home.name} {homeMarked}/{homeRoster.length} · {away.name}{" "}
              {awayMarked}/{awayRoster.length}
            </p>
          </div>
          <AvailabilityGrid
            matchId={match.id}
            slots={slots}
            mine={mine}
            players={players}
            homeName={home.name}
            awayName={away.name}
            canEdit={isPlayer && isOpen}
            now={now}
          />
        </section>
      ) : (
        <p className="card muted">
          Only players on these teams can see their availability.
        </p>
      )}
    </div>
  );
}
