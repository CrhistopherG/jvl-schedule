"use client";

import { Fragment, useMemo, useRef, useState, useTransition } from "react";
import { saveAvailability } from "@/app/matches/actions";
import { formatLocal, ZoneBadge } from "@/components/LocalTime";
import { MIN_PLAYERS, type SlotPlayers } from "@/lib/availability";
import { useMounted } from "@/lib/useMounted";

const pad = (number: number) => String(number).padStart(2, "0");

const toMinutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

function buildGrid(slots: string[]) {
  const days = new Map<string, string>();
  const times = new Set<string>();
  const cells = new Map<string, string>();

  for (const slot of slots) {
    const date = new Date(slot);
    const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
    if (!days.has(day)) days.set(day, formatLocal(slot, "date"));
    times.add(time);
    cells.set(`${day} ${time}`, slot);
  }
  return { days: [...days], times: [...times].sort(), cells };
}

export default function AvailabilityGrid({
  matchId,
  slots,
  mine,
  players = {},
  homeName,
  awayName,
  canEdit,
  now,
  onSave = saveAvailability,
}: {
  matchId: string;
  slots: string[];
  mine: string[];
  players?: SlotPlayers;
  homeName?: string;
  awayName?: string;
  canEdit: boolean;
  now: number;
  onSave?: (matchId: string, slots: string[]) => Promise<string>;
}) {
  const mounted = useMounted();
  const grid = useMemo(() => buildGrid(mounted ? slots : []), [slots, mounted]);
  const [selected, setSelected] = useState(() => new Set(mine));
  const [focus, setFocus] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();
  const drag = useRef<{ add: boolean; x: number; y: number } | null>(null);

  const changed =
    selected.size !== mine.length || mine.some((slot) => !selected.has(slot));
  const showSummary = homeName !== undefined && awayName !== undefined;
  const isPast = (slot: string) => new Date(slot).getTime() < now;

  function paint(slot: string, add: boolean) {
    if (saving || isPast(slot)) return;
    setMessage("");
    setSelected((current) => {
      if (current.has(slot) === add) return current;
      const next = new Set(current);
      if (add) next.add(slot);
      else next.delete(slot);
      return next;
    });
  }

  function dragTo(x: number, y: number) {
    const from = drag.current;
    if (!from) return;
    const steps = Math.ceil(Math.hypot(x - from.x, y - from.y) / 10) || 1;

    for (let step = 1; step <= steps; step++) {
      const slot = document
        .elementFromPoint(
          from.x + ((x - from.x) * step) / steps,
          from.y + ((y - from.y) * step) / steps,
        )
        ?.closest<HTMLElement>("[data-slot]")?.dataset.slot;
      if (slot) paint(slot, from.add);
    }
    drag.current = { add: from.add, x, y };
  }

  function save() {
    startSaving(async () => {
      const error = await onSave(matchId, [...selected]);
      setMessage(error || "Availability saved.");
    });
  }

  function cellColor(slot: string, editing: boolean) {
    if (editing) {
      if (selected.has(slot)) return "bg-emerald-500";
      if (isPast(slot)) return "slot-past";
      return "bg-white hover:bg-emerald-100 dark:bg-zinc-900 dark:hover:bg-emerald-950";
    }

    const home = players[slot]?.home.length ?? 0;
    const away = players[slot]?.away.length ?? 0;
    if (isPast(slot)) return "slot-past text-zinc-400";
    if (home >= MIN_PLAYERS && away >= MIN_PLAYERS) {
      return "bg-emerald-500 font-semibold text-white";
    }
    if (home >= MIN_PLAYERS || away >= MIN_PLAYERS) {
      return "bg-amber-200 text-amber-900 dark:bg-amber-900 dark:text-amber-100";
    }
    if (home + away > 0) {
      return "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400";
    }
    return "bg-white dark:bg-zinc-900";
  }

  function renderGrid(editing: boolean) {
    if (!mounted) {
      return (
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
      );
    }

    return (
      <div className="max-h-[60vh] overflow-auto rounded-xl border border-zinc-200 [scrollbar-width:thin] lg:max-h-none dark:border-zinc-800">
        <div
          className="grid text-[11px] select-none"
          style={{
            gridTemplateColumns: `2.5rem repeat(${grid.days.length}, minmax(2.5rem, 1fr))`,
          }}
          onPointerMove={(event) => dragTo(event.clientX, event.clientY)}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <div className="sticky top-0 left-0 z-20 bg-zinc-50 dark:bg-zinc-950" />
          {grid.days.map(([day, label]) => (
            <div
              key={day}
              className="sticky top-0 z-10 border-b border-l border-zinc-200 bg-zinc-50 py-1 text-center leading-4 font-semibold dark:border-zinc-800 dark:bg-zinc-950"
            >
              {label.split(", ").map((part) => (
                <span key={part} className="block whitespace-nowrap">
                  {part}
                </span>
              ))}
            </div>
          ))}

          {grid.times.map((time, index) => {
            const firstHalf = Number(time.slice(3)) < 30;
            const hasGap =
              index > 0 &&
              toMinutes(time) - toMinutes(grid.times[index - 1]) > 30;
            const line = firstHalf
              ? "border-t border-t-zinc-200 dark:border-t-zinc-800"
              : "border-t border-t-zinc-100 dark:border-t-zinc-900";

            return (
              <Fragment key={time}>
                {hasGap && (
                  <div className="col-span-full h-2 border-t border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950" />
                )}
                <div
                  className={`sticky left-0 z-10 h-6 bg-zinc-50 pr-1 text-right leading-4 text-zinc-500 lg:h-4 dark:bg-zinc-950 ${line}`}
                >
                  {firstHalf && time}
                </div>
                {grid.days.map(([day]) => {
                  const slot = grid.cells.get(`${day} ${time}`);
                  if (!slot) {
                    return (
                      <div
                        key={day}
                        className="border-l border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-950"
                      />
                    );
                  }

                  const count = players[slot];
                  return (
                    <div
                      key={day}
                      data-slot={editing ? slot : undefined}
                      title={formatLocal(slot, "full")}
                      className={`h-6 cursor-pointer overflow-hidden border-l border-l-zinc-200 text-center leading-6 lg:h-4 lg:leading-4 dark:border-l-zinc-800 ${line} ${cellColor(slot, editing)} ${
                        editing ? "touch-none" : ""
                      } ${
                        !editing && focus === slot
                          ? "ring-2 ring-zinc-900 ring-inset dark:ring-white"
                          : ""
                      }`}
                      onPointerDown={(event) => {
                        if (!editing) {
                          setFocus(slot);
                          return;
                        }
                        if (event.button !== 0) return;
                        event.preventDefault();
                        const cell = event.currentTarget;
                        if (cell.hasPointerCapture(event.pointerId)) {
                          cell.releasePointerCapture(event.pointerId);
                        }
                        const add = !selected.has(slot);
                        drag.current = {
                          add,
                          x: event.clientX,
                          y: event.clientY,
                        };
                        paint(slot, add);
                      }}
                    >
                      {!editing &&
                        count &&
                        `${count.home.length}·${count.away.length}`}
                    </div>
                  );
                })}
              </Fragment>
            );
          })}
        </div>
      </div>
    );
  }

  const pastLegend = slots.some(isPast) && (
    <span className="inline-flex items-center gap-1">
      <i className="slot-past size-3 rounded-sm border border-zinc-300 dark:border-zinc-700" />{" "}
      Already passed
    </span>
  );
  const legendClass =
    "flex flex-wrap content-start items-center gap-x-3 gap-y-1 text-xs text-zinc-600 lg:min-h-9 dark:text-zinc-400";

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-zinc-500">
        Times in your zone:{" "}
        {mounted && Intl.DateTimeFormat().resolvedOptions().timeZone}
      </p>

      <div
        className={`grid gap-6 ${canEdit && showSummary ? "lg:grid-cols-2 lg:gap-4" : ""}`}
      >
        {canEdit && (
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="font-semibold">My availability</h3>
            <div className={legendClass}>
              <span>
                Tap or drag over the cells to mark when you can play.
                <span className="lg:hidden">
                  {" "}
                  On mobile, scroll by dragging the hours column.
                </span>
              </span>
              {pastLegend}
            </div>
            {renderGrid(true)}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn"
                disabled={!changed || saving}
                onClick={save}
              >
                {saving ? "Saving..." : "Save availability"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={selected.size === 0 || saving}
                onClick={() => {
                  setMessage("");
                  setSelected(new Set());
                }}
              >
                Clear all
              </button>
              <span className="muted">{selected.size / 2} h marked</span>
              {changed && !saving && !message && (
                <span className="text-sm text-amber-600">
                  You have unsaved changes
                </span>
              )}
              <span aria-live="polite" className="muted">
                {message}
              </span>
            </div>
          </div>
        )}

        {showSummary && (
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="font-semibold">Team summary</h3>
            <div className={legendClass}>
              <span>
                Each cell: players from <b>{homeName}</b> · <b>{awayName}</b>
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="size-3 rounded-sm bg-emerald-500" /> both ≥{" "}
                {MIN_PLAYERS}
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="size-3 rounded-sm bg-amber-200 dark:bg-amber-900" />{" "}
                only one ≥ {MIN_PLAYERS}
              </span>
              {!canEdit && pastLegend}
            </div>
            {renderGrid(false)}
            {focus ? (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
                <p className="mb-2 font-medium">
                  {formatLocal(focus, "full")}
                  <ZoneBadge value={focus} />
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Names title={homeName} names={players[focus]?.home ?? []} />
                  <Names title={awayName} names={players[focus]?.away ?? []} />
                </div>
              </div>
            ) : (
              <p className="muted">Select a cell to see who can play.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Names({ title, names }: { title: string; names: string[] }) {
  return (
    <div>
      <p
        className={`font-medium ${
          names.length >= MIN_PLAYERS
            ? "text-emerald-600"
            : "text-zinc-600 dark:text-zinc-400"
        }`}
      >
        {title}: {names.length}
      </p>
      <p className="mt-1 muted">{names.join(", ") || "Nobody"}</p>
    </div>
  );
}
