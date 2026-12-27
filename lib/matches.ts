import { io } from "next/cache";

export type Round = {
  id: string;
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
};

export const ROUND_COLUMNS = "id, name, starts_at, ends_at, deadline";
export const MATCH_COLUMNS =
  "id, round_id, home_team_id, away_team_id, pick_home, pick_away, scheduled_at";

export const MATCH_LENGTH = 45 * 60 * 1000;

export function matchState(match: Match, round: Round) {
  if (match.scheduled_at) return "scheduled";
  if (Date.now() > new Date(round.deadline).getTime()) return "expired";
  if (match.pick_home || match.pick_away) return "proposed";
  return "pending";
}

// La hora actual solo se puede leer al atender una visita
export async function currentTime() {
  await io();
  return Date.now();
}