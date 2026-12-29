import { io } from "next/cache";
import type { Result } from "@/lib/results";

export type Round = {
  id: string;
  season_id: string;
  name: string;
  starts_at: string;
  ends_at: string;
  deadline: string;
};

export type Match = {
  id: string;
  round_id: string;
  home_team_id: string;
  away_team_id: string;
  pick_home: string | null;
  pick_away: string | null;
  scheduled_at: string | null;
  is_featured: boolean;
  result: Result | null;
};

export const ROUND_COLUMNS =
  "id, season_id, name, starts_at, ends_at, deadline";
export const MATCH_COLUMNS =
  "id, round_id, home_team_id, away_team_id, pick_home, pick_away, scheduled_at, is_featured, result:match_results(home_points, away_points, forfeit)";

export const MATCH_LENGTH = 45 * 60 * 1000;

export function matchState(match: Match, round: Round) {
  if (match.result) return "final";
  if (match.scheduled_at) return "scheduled";
  if (Date.now() > new Date(round.deadline).getTime()) return "expired";
  if (match.pick_home || match.pick_away) return "proposed";
  return "pending";
}

export async function currentTime() {
  await io();
  return Date.now();
}
