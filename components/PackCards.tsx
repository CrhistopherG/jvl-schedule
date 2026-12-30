"use client";

import { useState, useTransition } from "react";
import { savePackCards } from "@/app/card-studio/actions";
import CardImage from "@/components/CardImage";
import type { Card, Rarity } from "@/lib/cards";

type PickerCard = Pick<
  Card,
  "id" | "player_name" | "image_id" | "rarity_id" | "is_published"
>;

export default function PackCards({
  packId,
  cards,
  rarities,
  savedIds,
}: {
  packId: string;
  cards: PickerCard[];
  rarities: Rarity[];
  savedIds: string[];
}) {
  const [selected, setSelected] = useState(() => new Set(savedIds));
  const [search, setSearch] = useState("");
  const [rarityId, setRarityId] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const rarityById = new Map(rarities.map((rarity) => [rarity.id, rarity]));
  const shown = cards.filter(
    (card) =>
      (!rarityId || card.rarity_id === rarityId) &&
      card.player_name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const allShown =
    shown.length > 0 && shown.every((card) => selected.has(card.id));
  const hasChanges =
    selected.size !== savedIds.length ||
    savedIds.some((id) => !selected.has(id));

  function setCards(ids: string[], isSelected: boolean) {
    const next = new Set(selected);
    for (const id of ids) {
      if (isSelected) next.add(id);
      else next.delete(id);
    }
    setMessage("");
    setSelected(next);
  }

  function handleSave() {
    startTransition(async () => {
      try {
        setMessage((await savePackCards(packId, [...selected])).message);
      } catch {
        setMessage("Could not save. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          aria-label="Search a player"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search a player"
          className="input grow basis-40 sm:max-w-60"
        />
        <select
          aria-label="Rarity"
          value={rarityId}
          onChange={(event) => setRarityId(event.target.value)}
          className="input"
        >
          <option value="">All rarities</option>
          {rarities.map((rarity) => (
            <option key={rarity.id} value={rarity.id}>
              {rarity.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending || !shown.length}
          onClick={() =>
            setCards(
              shown.map((card) => card.id),
              !allShown,
            )
          }
          className="btn-secondary"
        >
          {allShown ? "Unselect shown" : "Select shown"}
        </button>
      </div>

      {!shown.length && <p className="muted">No cards found.</p>}
      <ul className="grid max-h-[70vh] grid-cols-3 gap-3 overflow-y-auto p-1 sm:grid-cols-5 lg:grid-cols-7">
        {shown.map((card) => {
          const rarity = rarityById.get(card.rarity_id);

          return (
            <li key={card.id} className="min-w-0">
              <label className="relative flex cursor-pointer flex-col gap-1.5 rounded-xl border-2 border-transparent p-1.5 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-zinc-500">
                <input
                  type="checkbox"
                  checked={selected.has(card.id)}
                  disabled={pending}
                  onChange={(event) =>
                    setCards([card.id], event.target.checked)
                  }
                  className="absolute top-3 left-3 size-5 cursor-pointer accent-primary"
                />
                <CardImage imageId={card.image_id} alt="" />
                <span className="truncate text-sm font-medium">
                  {card.player_name}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: rarity?.color }}
                  />
                  <span className="truncate">
                    {rarity?.name}
                    {!card.is_published && " · Draft"}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || !hasChanges}
          onClick={handleSave}
          className="btn"
        >
          {pending ? "Saving..." : `Save cards (${selected.size})`}
        </button>
        <p aria-live="polite" className="muted">
          {hasChanges && !pending ? "You have unsaved changes." : message}
        </p>
      </div>
    </div>
  );
}