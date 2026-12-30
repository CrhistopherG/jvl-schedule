import Link from "next/link";
import { publishDrafts } from "@/app/card-studio/actions";
import ActionForm from "@/components/ActionForm";
import CardForm from "@/components/CardForm";
import CardImage from "@/components/CardImage";
import {
  CARD_COLUMNS,
  RARITY_COLUMNS,
  type Card,
  type Rarity,
} from "@/lib/cards";
import { SEASON_COLUMNS, type Season } from "@/lib/seasons";
import { getStudioAccess } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";

export default async function LibraryPage() {
  const { isAdmin } = await getStudioAccess();
  const supabase = await createClient();
  const [
    { data: cards },
    { data: rarities },
    { data: teams },
    { data: seasons },
  ] = await Promise.all([
    supabase
      .from("cards")
      .select(CARD_COLUMNS)
      .order("player_name")
      .overrideTypes<Card[], { merge: false }>(),
    supabase
      .from("rarities")
      .select(RARITY_COLUMNS)
      .order("rank")
      .overrideTypes<Rarity[], { merge: false }>(),
    supabase.from("teams").select("id, name").order("name"),
    supabase
      .from("seasons")
      .select(SEASON_COLUMNS)
      .overrideTypes<Season[], { merge: false }>(),
  ]);
  const teamNames = new Map(teams?.map((team) => [team.id, team.name]));
  const drafts = cards?.filter((card) => !card.is_published) ?? [];

  if (!cards || !rarities) {
    return <p className="card muted">Could not load the cards. Try again.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Card library</h1>
        <p className="muted">
          {cards.length - drafts.length} published · {drafts.length} drafts
        </p>
      </div>

      <details className="card">
        <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
          + New card
        </summary>
        <div className="mt-4">
          <CardForm
            rarities={rarities}
            teams={teams ?? []}
            seasons={seasons ?? []}
          />
        </div>
      </details>

      {isAdmin && drafts.length > 0 && (
        <ActionForm
          action={publishDrafts}
          confirm={`Publish all ${drafts.length} drafts?`}
        >
          {drafts.map((card) => (
            <input key={card.id} type="hidden" name="card_id" value={card.id} />
          ))}
          <button className="btn">Publish all drafts ({drafts.length})</button>
        </ActionForm>
      )}

      {cards.length === 0 && (
        <p className="card muted">No cards yet. Add the first one.</p>
      )}
      {rarities.map((rarity) => {
        const group = cards.filter((card) => card.rarity_id === rarity.id);
        if (!group.length) return null;

        return (
          <section key={rarity.id} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 section-title">
              <span
                aria-hidden
                className="size-3 rounded-full"
                style={{ backgroundColor: rarity.color }}
              />
              {rarity.name} ({group.length})
            </h2>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {group.map((card) => (
                <li key={card.id} className="min-w-0">
                  <Link
                    href={`/card-studio/cards/${card.id}`}
                    className="flex flex-col gap-2 hover:underline"
                  >
                    <CardImage imageId={card.image_id} alt="" />
                    <span className="flex flex-col gap-1 text-sm">
                      <span className="truncate font-medium">
                        {card.player_name}
                      </span>
                      <span className="truncate muted">
                        {teamNames.get(card.team_id ?? "") ?? "No team"}
                      </span>
                      {!card.is_published && (
                        <span className="badge self-start bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Draft
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}