import { io } from "next/cache";
import LocalTime from "./LocalTime";
import { matchState, type Match, type Round } from "@/lib/matches";
import { resultLabel } from "@/lib/results";

export default async function MatchStatus({
  match,
  round,
}: {
  match: Match;
  round: Round;
}) {
  await io();
  const state = matchState(match, round);
  if (match.result) {
    return (
      <span className="badge bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
        {resultLabel(match.result)}
      </span>
    );
  }

  if (state === "scheduled" && match.scheduled_at) {
    return (
      <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200">
        Scheduled: <LocalTime value={match.scheduled_at} />
      </span>
    );
  }
  if (state === "expired") {
    return (
      <span className="badge bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
        Not agreed (deadline passed)
      </span>
    );
  }
  if (state === "proposed") {
    return (
      <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        Time proposed
      </span>
    );
  }
  return (
    <span className="badge bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
      Waiting for availability
    </span>
  );
}
