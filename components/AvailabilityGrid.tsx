"use client";

import { Fragment, useMemo, useRef, useState, useTransition } from "react";
import { saveAvailability } from "@/app/matches/actions";
import { formatLocal, ZoneBadge } from "@/components/LocalTime";
import { MIN_PLAYERS, type SlotPlayers } from "@/lib/availability";
import { useMounted } from "@/lib/useMounted";

const pad = (number: number) => String(number).padStart(2, "0");

// Acomoda los bloques UTC en días (columnas) y horas (filas) locales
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
  players,
  homeName,
  awayName,
  canEdit,
  now,
}: {
  matchId: string;
  slots: string[];
  mine: string[];
  players: SlotPlayers;
  homeName: string;
  awayName: string;
  canEdit: boolean;
  now: number;
}) {
  const mounted = useMounted();
  const grid = useMemo(() => buildGrid(mounted ? slots : []), [slots, mounted]);
  const [showTeams, setShowTeams] = useState(false);
  const [selected, setSelected] = useState(() => new Set(mine));
  const [focus, setFocus] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [saving, startSaving] = useTransition();
  const drag = useRef<{ add: boolean; x: number; y: number } | null>(null);

  const editing = canEdit && !showTeams;
  const changed =
    selected.size !== mine.length || mine.some((slot) => !selected.has(slot));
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

  // Pinta todo el recorrido, aunque el puntero se mueva rápido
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
      const error = await saveAvailability(matchId, [...selected]);
      setMessage(error || "Availability saved.");
    });
  }

  function cellColor(slot: string) {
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

  const tabClass = (active: boolean) =>
    `cursor-pointer rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
      active
        ? "bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-900"
        : ""
    }`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-950">
          {canEdit && (
            <button
              type="button"
              aria-pressed={editing}
              onClick={() => setShowTeams(false)}
              className={tabClass(editing)}
            >
              My availability
            </button>
          )}
          <button
            type="button"
            aria-pressed={!editing}
            onClick={() => setShowTeams(true)}
            className={tabClass(!editing)}
          >
            Team summary
          </button>
        </div>
        <span className="text-xs text-zinc-500">
          Times in your zone:{" "}
          {mounted && Intl.DateTimeFormat().resolvedOptions().timeZone}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
        {editing ? (
          <p className="text-sm">
            Tap or drag over the cells to mark when you can play. On mobile,
            scroll by dragging the hours column.
          </p>
        ) : (
          <>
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
          </>
        )}
        {slots.some(isPast) && (
          <span className="inline-flex items-center gap-1">
            <i className="slot-past size-3 rounded-sm border border-zinc-300 dark:border-zinc-700" />{" "}
            Already passed
          </span>
        )}
      </div>

      {mounted ? (
        <div className="max-h-[70vh] overflow-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <div
            className="grid text-xs select-none"
            style={{
              gridTemplateColumns: `4rem repeat(${grid.days.length}, minmax(4.25rem, 1fr))`,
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
                className="sticky top-0 z-10 border-b border-l border-zinc-200 bg-zinc-50 px-1 py-2 text-center font-semibold dark:border-zinc-800 dark:bg-zinc-950"
              >
                {label}
              </div>
            ))}

            {grid.times.map((time) => {
              const firstHalf = Number(time.slice(3)) < 30;
              const line = firstHalf
                ? "border-t border-t-zinc-200 dark:border-t-zinc-800"
                : "border-t border-t-zinc-100 dark:border-t-zinc-900";

              return (
                <Fragment key={time}>
                  <div
                    className={`sticky left-0 z-10 bg-zinc-50 pr-1 text-right text-zinc-500 dark:bg-zinc-950 ${line}`}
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
                        data-slot={slot}
                        title={formatLocal(slot, "full")}
                        className={`h-7 border-l border-l-zinc-200 text-center leading-7 dark:border-l-zinc-800 ${line} ${cellColor(slot)} ${
                          editing ? "cursor-pointer touch-none" : ""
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
      ) : (
        <div className="h-64 animate-pulse rounded-xl bg-zinc-100 dark:bg-zinc-800" />
      )}

      {!editing && focus && (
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
      )}

      {editing && (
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
      )}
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
