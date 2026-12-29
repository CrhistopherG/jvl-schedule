import type { Match, Round } from "@/lib/matches";
import { scoreMatch } from "@/lib/results";

export type Zone = "qualified" | "playIn" | "eliminated";

export type Cutoffs = {
  qualified_until: number;
  play_in_until: number;
};

type Team = {
  id: string;
  name: string;
  logo_path: string | null;
};

export type Standing = Team & {
  played: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  difference: number;
  points: number;
};

export function buildStandings(
  teams: Team[],
  matches: Match[],
  rounds: Round[],
): Standing[] {
  const table = new Map<string, Standing>(
    teams.map((team) => [
      team.id,
      {
        ...team,
        played: 0,
        wins: 0,
        losses: 0,
        setsWon: 0,
        setsLost: 0,
        difference: 0,
        points: 0,
      },
    ]),
  );
  const roundEnd = new Map(rounds.map((round) => [round.id, round.ends_at]));
  const playedAt = (match: Match) =>
    new Date(
      match.scheduled_at ?? roundEnd.get(match.round_id) ?? 0,
    ).getTime();

  const finished = matches
    .filter((match) => match.result)
    .sort((a, b) => playedAt(a) - playedAt(b));

  for (const match of finished) {
    const { winner, sets, points, difference } = scoreMatch(match.result!);

    for (const side of ["home", "away"] as const) {
      const row = table.get(
        side === "home" ? match.home_team_id : match.away_team_id,
      );
      if (!row) continue;

      row.played += 1;
      if (winner === side) row.wins += 1;
      else row.losses += 1;
      row.setsWon += sets[side];
      row.setsLost += sets[side === "home" ? "away" : "home"];
      row.points += points[side];
      row.difference = side === "home" ? difference : 0 - difference;
    }
  }

  return [...table.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.difference - a.difference ||
      a.name.localeCompare(b.name),
  );
}

export function standingZone(position: number, cutoffs: Cutoffs): Zone {
  if (position <= cutoffs.qualified_until) return "qualified";
  if (position <= cutoffs.play_in_until) return "playIn";
  return "eliminated";
}