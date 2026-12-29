"use client";

import { usePathname, useRouter } from "next/navigation";
import type { Season } from "@/lib/seasons";

export default function SeasonSelect({
  seasons,
  selected,
}: {
  seasons: Season[];
  selected: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  if (seasons.length < 2) return null;

  return (
    <label className="label">
      Season
      <select
        className="input"
        value={selected}
        onChange={(event) =>
          router.push(`${pathname}?season=${event.target.value}`)
        }
      >
        {seasons.map((season) => (
          <option key={season.id} value={season.id}>
            {season.name}
            {season.is_current && " (current)"}
          </option>
        ))}
      </select>
    </label>
  );
}