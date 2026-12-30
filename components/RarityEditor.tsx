"use client";

import { useState, useTransition } from "react";
import { saveRarities } from "@/app/card-studio/actions";
import { EFFECTS, type Effect, type Rarity } from "@/lib/cards";

type Row = Omit<Rarity, "id"> & { key: string; id: string | null };

const toRows = (rarities: Rarity[]): Row[] =>
  rarities.map((rarity) => ({ ...rarity, key: rarity.id }));

export default function RarityEditor({
  rarities,
  usedRarities,
}: {
  rarities: Rarity[];
  usedRarities: string[];
}) {
  const [rows, setRows] = useState(toRows(rarities));
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function update(next: Row[]) {
    setMessage("");
    setRows(next);
  }

  function change(key: string, values: Partial<Row>) {
    update(rows.map((row) => (row.key === key ? { ...row, ...values } : row)));
  }

  function moveUp(index: number) {
    const next = [...rows];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    update(next);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await saveRarities(
          rows.map(({ id, name, color, effect }) => ({
            id,
            name,
            color,
            effect,
          })),
        );
        setMessage(result.message);
        if (result.rarities) setRows(toRows(result.rarities));
      } catch {
        setMessage("Could not save. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset
        disabled={pending}
        className="flex min-w-0 flex-col gap-5 sm:gap-3"
      >
        {rows.map((row, index) => (
          <div key={row.key} className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              aria-label="Rarity color"
              value={row.color}
              onChange={(event) =>
                change(row.key, { color: event.target.value })
              }
              className="size-9 shrink-0 cursor-pointer rounded-lg"
            />
            <input
              aria-label="Rarity name"
              value={row.name}
              onChange={(event) =>
                change(row.key, { name: event.target.value })
              }
              required
              minLength={2}
              maxLength={24}
              placeholder="Name"
              className="input grow basis-40 sm:max-w-60"
            />
            <select
              aria-label={`Effect of ${row.name || "this rarity"}`}
              value={row.effect}
              onChange={(event) =>
                change(row.key, { effect: event.target.value as Effect })
              }
              className="input"
            >
              {EFFECTS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label={`Move ${row.name || "this rarity"} up`}
              disabled={index === 0}
              onClick={() => moveUp(index)}
              className="btn-secondary px-3"
            >
              ↑
            </button>
            {row.id && usedRarities.includes(row.id) ? (
              <span className="w-18 text-center muted">In use</span>
            ) : (
              <button
                type="button"
                disabled={rows.length === 1}
                onClick={() =>
                  update(rows.filter((other) => other.key !== row.key))
                }
                className="w-18 cursor-pointer text-sm font-medium text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-50 dark:text-red-400"
              >
                Remove
              </button>
            )}
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button className="btn">
            {pending ? "Saving..." : "Save rarities"}
          </button>
          <button
            type="button"
            disabled={rows.length >= 10}
            onClick={() =>
              update([
                ...rows,
                {
                  key: crypto.randomUUID(),
                  id: null,
                  name: "",
                  color: "#a1a1aa",
                  effect: "tilt",
                },
              ])
            }
            className="btn-secondary"
          >
            Add rarity
          </button>
        </div>
        <p aria-live="polite" className="muted">
          {message}
        </p>
      </fieldset>
    </form>
  );
}