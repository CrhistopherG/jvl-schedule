"use client";

import { useState, useTransition } from "react";
import { savePackChances } from "@/app/card-studio/actions";
import type { PackChance, Rarity } from "@/lib/cards";

const SUGGESTED = ["60", "22", "12", "5", "1"];

export default function PackChances({
  packId,
  rarities,
  chances,
  cardCounts,
}: {
  packId: string;
  rarities: Rarity[];
  chances: PackChance[];
  cardCounts: Record<string, number>;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    chances.length || rarities.length !== SUGGESTED.length
      ? Object.fromEntries(
          chances.map(({ rarity_id, chance }) => [rarity_id, String(chance)]),
        )
      : Object.fromEntries(
          rarities.map(({ id }, index) => [id, SUGGESTED[index]]),
        ),
  );
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const total =
    Math.round(
      rarities.reduce((sum, { id }) => sum + Number(values[id] ?? 0), 0) * 100,
    ) / 100;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        const result = await savePackChances(
          packId,
          rarities
            .map(({ id }) => ({ rarity_id: id, chance: Number(values[id]) }))
            .filter(({ chance }) => chance > 0),
        );
        setMessage(result.message);
      } catch {
        setMessage("Could not save. Check your connection and try again.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-3">
        {rarities.map(({ id, name, color }) => {
          const count = cardCounts[id] ?? 0;
          const chance = Number(values[id] ?? 0);

          return (
            <label
              key={id}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm"
            >
              <span
                aria-hidden
                className="size-3 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="w-28 truncate font-medium">{name}</span>
              <input
                type="number"
                value={values[id] ?? ""}
                onChange={(event) => {
                  setMessage("");
                  setValues({ ...values, [id]: event.target.value });
                }}
                min={0}
                max={100}
                step={0.01}
                placeholder="0"
                className="input w-22"
              />
              %
              <span
                className={
                  chance > 0 === count > 0
                    ? "muted"
                    : "text-amber-700 dark:text-amber-400"
                }
              >
                {chance > 0 && count === 0
                  ? "No published cards in this pack"
                  : chance === 0 && count > 0
                    ? "These cards can't come out"
                    : `Published cards: ${count}`}
              </span>
            </label>
          );
        })}
        <p
          className={`text-sm font-medium ${
            total === 100
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-red-700 dark:text-red-400"
          }`}
        >
          Total: {total}%{total !== 100 && " (it must be 100%)"}
        </p>
        <button disabled={total !== 100} className="btn self-start">
          {pending ? "Saving..." : "Save chances"}
        </button>
        <p aria-live="polite" className="muted">
          {message}
        </p>
      </fieldset>
    </form>
  );
}