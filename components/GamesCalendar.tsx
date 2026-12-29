"use client";

import Link from "next/link";
import { useState } from "react";
import LocalTime, { ZoneBadge } from "@/components/LocalTime";
import TeamLogo from "@/components/TeamLogo";
import type { Round } from "@/lib/matches";
import { resultLabel, scoreMatch, type Result } from "@/lib/results";
import { useMounted } from "@/lib/useMounted";
import FeaturedStar from "@/components/FeaturedStar";

type Team = { id: string; name: string; logo_path: string | null };

export type Game = {
  id: string;
  round: Round;
  home: Team;
  away: Team;
  scheduledAt: string | null;
  result: Result | null;
  isFeatured: boolean;
  state: "final" | "scheduled" | "played" | "proposed" | "pending" | "expired";
};

const STATES = {
  proposed: {
    text: "Time proposed",
    color: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  pending: {
    text: "Waiting for availability",
    color: "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
  expired: {
    text: "Not agreed",
    color: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  },
};

const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("en", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("en", {
    hour: "2-digit",
    minute: "2-digit",
  });

const byTime = (a: Game, b: Game) =>
  new Date(a.scheduledAt ?? 0).getTime() -
  new Date(b.scheduledAt ?? 0).getTime();

const byDeadline = (a: Game, b: Game) =>
  new Date(a.round.deadline).getTime() - new Date(b.round.deadline).getTime();

function groupGames(games: Game[], getKey: (game: Game) => string) {
  const groups = new Map<string, Game[]>();
  for (const game of games) {
    const key = getKey(game);
    groups.set(key, [...(groups.get(key) ?? []), game]);
  }
  return [...groups];
}

function TeamName({ team }: { team: Team }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <TeamLogo name={team.name} path={team.logo_path} size={32} />
      <span className="truncate font-semibold">{team.name}</span>
    </span>
  );
}

function ResultCard({ game, result }: { game: Game; result: Result }) {
  const { winner } = scoreMatch(result);
  const rows = [
    {
      side: "home",
      team: game.home,
      scores: result.home_points,
      rival: result.away_points,
    },
    {
      side: "away",
      team: game.away,
      scores: result.away_points,
      rival: result.home_points,
    },
  ];

  return (
    <li className="min-w-0">
      <Link
        href={`/matches/${game.id}`}
        className="card flex h-full flex-col gap-3 transition hover:border-zinc-400 dark:hover:border-zinc-600"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="truncate muted">
            {game.isFeatured && (
              <>
                <FeaturedStar />
                {" · "}
              </>
            )}
            {game.scheduledAt && (
              <>
                <time dateTime={game.scheduledAt}>
                  {formatTime(game.scheduledAt)}
                </time>
                {" · "}
              </>
            )}
            {game.round.name}
          </span>
          <span className="badge shrink-0 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            {resultLabel(result)}
          </span>
        </span>
        {rows.map(({ side, team, scores, rival }) => (
          <span key={side} className="flex items-center gap-2">
            <TeamName team={team} />
            {winner === side && (
              <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Winner
              </span>
            )}
            <span className="ml-auto flex shrink-0 tabular-nums">
              {scores.map((score, index) => (
                <span
                  key={index}
                  className={`w-7 text-right ${
                    score > rival[index]
                      ? "font-bold text-emerald-700 dark:text-emerald-300"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {score}
                </span>
              ))}
            </span>
          </span>
        ))}
      </Link>
    </li>
  );
}

function GameCard({ game }: { game: Game }) {
  if (game.result) return <ResultCard game={game} result={game.result} />;

  return (
    <li className="min-w-0">
      <Link
        href={`/matches/${game.id}`}
        className="card flex h-full items-center justify-between gap-4 transition hover:border-zinc-400 dark:hover:border-zinc-600"
      >
        <span className="flex min-w-0 flex-col gap-2">
          <TeamName team={game.home} />
          <TeamName team={game.away} />
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1 text-right">
          {game.isFeatured && <FeaturedStar />}
          {game.scheduledAt && (
            <>
              <time dateTime={game.scheduledAt} className="font-semibold">
                {formatTime(game.scheduledAt)}
              </time>
              <span className="max-w-28 truncate muted">{game.round.name}</span>
            </>
          )}
          {game.state !== "final" &&
            game.state !== "scheduled" &&
            game.state !== "played" && (
              <span className={`badge ${STATES[game.state].color}`}>
                {STATES[game.state].text}
              </span>
            )}
        </span>
      </Link>
    </li>
  );
}

function Section({
  title,
  empty,
  groups,
}: {
  title: string;
  empty: string;
  groups: { key: string; heading: React.ReactNode; games: Game[] }[];
}) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="section-title">{title}</h2>
      {groups.length === 0 && <p className="card muted">{empty}</p>}
      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-2">
          <h3 className="muted font-medium">{group.heading}</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {group.games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default function GamesCalendar({
  games,
  rounds,
  teams,
}: {
  games: Game[];
  rounds: Round[];
  teams: Team[];
}) {
  const mounted = useMounted();
  const [roundId, setRoundId] = useState("");
  const [teamId, setTeamId] = useState("");

  if (!mounted) {
    return (
      <div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
    );
  }

  const visible = games.filter(
    (game) =>
      (!roundId || game.round.id === roundId) &&
      (!teamId || game.home.id === teamId || game.away.id === teamId),
  );
  const groupByDay = (list: Game[]) =>
    groupGames(list, (game) =>
      game.scheduledAt ? formatDay(game.scheduledAt) : "No match time",
    ).map(([day, dayGames]) => ({ key: day, heading: day, games: dayGames }));

  const upcoming = visible
    .filter((game) => game.state === "scheduled")
    .sort(byTime);
  const played = visible
    .filter((game) => game.state === "played" || game.state === "final")
    .sort((a, b) => byTime(b, a));
  const unscheduled = visible
    .filter((game) => !game.scheduledAt && !game.result)
    .sort(byDeadline);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="label">
            Round
            <select
              className="input"
              value={roundId}
              onChange={(event) => setRoundId(event.target.value)}
            >
              <option value="">All rounds</option>
              {rounds.map((round) => (
                <option key={round.id} value={round.id}>
                  {round.name}
                </option>
              ))}
            </select>
          </label>
          <label className="label">
            Team
            <select
              className="input"
              value={teamId}
              onChange={(event) => setTeamId(event.target.value)}
            >
              <option value="">All teams</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="muted">
          Times are shown in your time zone <ZoneBadge />
        </p>
      </div>

      <Section
        title={`Upcoming (${upcoming.length})`}
        empty="No upcoming matches."
        groups={groupByDay(upcoming)}
      />
      <Section
        title={`To be scheduled (${unscheduled.length})`}
        empty="No matches waiting for a time."
        groups={groupGames(unscheduled, (game) => game.round.id).map(
          ([id, roundGames]) => ({
            key: id,
            heading: (
              <>
                {roundGames[0].round.name} · Deadline:{" "}
                <LocalTime value={roundGames[0].round.deadline} />
              </>
            ),
            games: roundGames,
          }),
        )}
      />
      <Section
        title={`Played (${played.length})`}
        empty="No matches played yet."
        groups={groupByDay(played)}
      />
    </div>
  );
}
