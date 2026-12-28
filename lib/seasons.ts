import type { Cutoffs } from "@/lib/standings";

export type Season = Cutoffs & {
  id: string;
  name: string;
  is_current: boolean;
};

export const SEASON_COLUMNS =
  "id, name, is_current, qualified_until, play_in_until";

export function pickSeason(
  seasons: Season[],
  wanted: string | string[] | undefined,
) {
  return (
    seasons.find((season) => season.id === wanted) ??
    seasons.find((season) => season.is_current)
  );
}