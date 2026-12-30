import { saveCard } from "@/app/card-studio/actions";
import ImageForm from "@/components/ImageForm";
import { POSITIONS, type Card, type Rarity } from "@/lib/cards";
import type { Season } from "@/lib/seasons";

export default function CardForm({
  card,
  rarities,
  teams,
  seasons,
}: {
  card?: Card;
  rarities: Rarity[];
  teams: { id: string; name: string }[];
  seasons: Season[];
}) {
  const currentSeason = seasons.find((season) => season.is_current);

  return (
    <ImageForm
      action={saveCard}
      images={[
        {
          name: "image_id",
          label: "Card",
          hint: "Flat front, 1000 × 1500 px",
          imageId: card?.image_id,
          sizes: ["full", "thumb"],
        },
        {
          name: "mask_id",
          label: "Shine (optional)",
          hint: "Black and white. White areas shine.",
          imageId: card?.mask_id,
          sizes: ["mask"],
        },
      ]}
      button={card ? "Save card" : "Save draft"}
      resetFields={card ? [] : ["player_name", "nickname", "rating"]}
    >
      <input type="hidden" name="card_id" value={card?.id ?? ""} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">
          Player name
          <input
            name="player_name"
            defaultValue={card?.player_name}
            required
            maxLength={40}
            className="input"
          />
        </label>
        <label className="label">
          Nickname (optional)
          <input
            name="nickname"
            defaultValue={card?.nickname ?? ""}
            maxLength={40}
            placeholder="The Phenom"
            className="input"
          />
        </label>
        <label className="label">
          Rarity
          <select
            name="rarity_id"
            defaultValue={card?.rarity_id}
            required
            className="input"
          >
            {rarities.map((rarity) => (
              <option key={rarity.id} value={rarity.id}>
                {rarity.name}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Team
          <select
            name="team_id"
            defaultValue={card?.team_id ?? ""}
            className="input"
          >
            <option value="">No team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Season
          <select
            name="season_id"
            defaultValue={card?.season_id ?? currentSeason?.id}
            required
            className="input"
          >
            {seasons.map((season) => (
              <option key={season.id} value={season.id}>
                {season.name}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Position (optional)
          <select
            name="position"
            defaultValue={card?.position ?? ""}
            className="input"
          >
            <option value="">None</option>
            {POSITIONS.map((position) => (
              <option key={position}>{position}</option>
            ))}
          </select>
        </label>
        <label className="label">
          Rating (optional)
          <input
            name="rating"
            type="number"
            defaultValue={card?.rating ?? ""}
            min={1}
            max={99}
            className="input"
          />
        </label>
      </div>
    </ImageForm>
  );
}