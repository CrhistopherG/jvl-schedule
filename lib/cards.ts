export const CARD_BUCKET = "cards";

export const POSITIONS = [
  "Setter",
  "Outside Hitter",
  "Opposite Hitter",
  "Middle Blocker",
  "Libero",
  "Defensive Specialist",
];

export const EFFECTS = [
  { value: "tilt", label: "Tilt only" },
  { value: "shine", label: "Shine" },
  { value: "holo", label: "Holographic" },
] as const;

export type Effect = (typeof EFFECTS)[number]["value"];

export type Pack = {
  id: string;
  name: string;
  description: string;
  cards_per_pack: number;
  image_id: string | null;
};

export type Rarity = {
  id: string;
  name: string;
  color: string;
  effect: Effect;
};

export type PackChance = { rarity_id: string; chance: number };

export type Card = {
  id: string;
  rarity_id: string;
  season_id: string;
  team_id: string | null;
  player_name: string;
  nickname: string | null;
  position: string | null;
  rating: number | null;
  image_id: string;
  mask_id: string | null;
  is_published: boolean;
};

export type SaveResult = { ok: boolean; message: string };

export type ImageSize = "full" | "thumb" | "mask";

export const PACK_COLUMNS = "id, name, description, cards_per_pack, image_id";
export const RARITY_COLUMNS = "id, name, color, effect";
export const CARD_COLUMNS =
  "id, rarity_id, season_id, team_id, player_name, nickname, position, rating, image_id, mask_id, is_published";

export function cardImageUrl(imageId: string, size: ImageSize) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${CARD_BUCKET}/${imageId}/${size}`;
}