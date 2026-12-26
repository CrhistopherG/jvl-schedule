"use client";

import { useState, useTransition } from "react";
import { pickSlot } from "@/app/matches/actions";
import LocalTime from "@/components/LocalTime";
import { MIN_PLAYERS, type Suggestion } from "@/lib/availability";

export default function SchedulePanel({
  matchId,
  homeName,
  awayName,
  suggestions,
  valid,
  pickHome,
  pickAway,
  mySide,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
  suggestions: Suggestion[];
  valid: Suggestion[];
  pickHome: string | null;
  pickAway: string | null;
  mySide: "home" | "away" | null;
}) {
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSaving] = useTransition();

  const isHome = mySide === "home";
  const myPick = mySide && (isHome ? pickHome : pickAway);
  const rivalPick = mySide && (isHome ? pickAway : pickHome);
  const options = showAll ? valid : suggestions;

  function choose(slot: string | null) {
    startSaving(async () => {
      setError(await pickSlot(matchId, slot));
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {rivalPick && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-800 dark:bg-amber-950">
          <p>
            The captain of <b>{isHome ? awayName : homeName}</b> proposed{" "}
            <b>
              <LocalTime value={rivalPick} />
            </b>
          </p>
          <button
            type="button"
            className="btn"
            disabled={saving}
            onClick={() => choose(rivalPick)}
          >
            Accept
          </button>
        </div>
      )}

      {myPick && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <p>
            You proposed{" "}
            <b>
              <LocalTime value={myPick} />
            </b>
            . Waiting for the other captain.
          </p>
          <button
            type="button"
            className="btn-secondary"
            disabled={saving}
            onClick={() => choose(null)}
          >
            Withdraw
          </button>
        </div>
      )}

      {options.length === 0 ? (
        <p className="muted">
          There&apos;s no time yet where both teams have at least {MIN_PLAYERS}{" "}
          players. Ask your team to mark their availability.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {options.map(({ slot, home, away }) => (
            <li
              key={slot}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div>
                <p className="font-medium">
                  <LocalTime value={slot} />
                </p>
                <p className="text-xs text-zinc-500">
                  {homeName}: {home} · {awayName}: {away}
                  {pickHome === slot && ` · ✓ ${homeName}`}
                  {pickAway === slot && ` · ✓ ${awayName}`}
                </p>
              </div>
              {mySide && myPick !== slot && (
                <button
                  type="button"
                  className="btn"
                  disabled={saving}
                  onClick={() => choose(slot)}
                >
                  {rivalPick === slot ? "Accept" : "Propose"}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {valid.length > suggestions.length && (
        <button
          type="button"
          className="cursor-pointer self-start text-sm underline"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? "Show only the best"
            : `See all valid times (${valid.length})`}
        </button>
      )}

      <p aria-live="polite" className="text-sm text-red-600 empty:hidden">
        {error}
      </p>
      {mySide && (
        <p className="text-xs text-zinc-500">
          The match is scheduled when both captains accept the same time.
        </p>
      )}
    </div>
  );
}