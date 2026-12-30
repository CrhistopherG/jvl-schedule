import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCard, setPublished } from "@/app/card-studio/actions";
import ActionForm from "@/components/ActionForm";
import CardForm from "@/components/CardForm";
import LiveCard from "@/components/LiveCard";
import {
  CARD_COLUMNS,
  RARITY_COLUMNS,
  type Card,
  type Rarity,
} from "@/lib/cards";
import { SEASON_COLUMNS, type Season } from "@/lib/seasons";
import { getStudioAccess } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";

export default async function CardPage({
  params,
}: PageProps<"/card-studio/cards/[id]">) {
  const { isAdmin } = await getStudioAccess();
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: card },
    { data: rarities },
    { data: teams },
    { data: seasons },
  ] = await Promise.all([
    supabase
      .from("cards")
      .select(CARD_COLUMNS)
      .eq("id", id)
      .maybeSingle<Card>(),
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
  const rarity = rarities?.find((item) => item.id === card?.rarity_id);
  if (!card || !rarities || !rarity) notFound();

  const canEdit = isAdmin || !card.is_published;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/card-studio" className="muted">
          ← Back to the library
        </Link>
        <h1 className="page-title wrap-break-word">{card.player_name}</h1>
        {card.nickname && <p className="muted">{card.nickname}</p>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
        <div className="mx-auto flex w-full max-w-72 flex-col gap-4">
          <LiveCard
            name={card.player_name}
            imageId={card.image_id}
            maskId={card.mask_id}
            effect={rarity.effect}
          />
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="badge bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ backgroundColor: rarity.color }}
              />
              {rarity.name}
            </span>
            <span
              className={`badge ${
                card.is_published
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              }`}
            >
              {card.is_published ? "Published" : "Draft"}
            </span>
          </div>
          {isAdmin && (
            <ActionForm action={setPublished} className="text-center">
              <input type="hidden" name="card_id" value={card.id} />
              <input
                type="hidden"
                name="published"
                value={String(!card.is_published)}
              />
              <button className={card.is_published ? "btn-secondary" : "btn"}>
                {card.is_published ? "Move to drafts" : "Publish card"}
              </button>
            </ActionForm>
          )}
        </div>

        {canEdit ? (
          <div className="flex min-w-0 flex-col gap-6">
            <section className="card flex flex-col gap-4">
              <h2 className="section-title">Edit card</h2>
              <CardForm
                card={card}
                rarities={rarities}
                teams={teams ?? []}
                seasons={seasons ?? []}
              />
            </section>
            <ActionForm
              action={deleteCard}
              confirm={`Delete the ${card.player_name} card? This cannot be undone.`}
            >
              <input type="hidden" name="card_id" value={card.id} />
              <button className="btn-danger">Delete card</button>
            </ActionForm>
          </div>
        ) : (
          <p className="card muted">
            This card is published. Ask an admin to change it.
          </p>
        )}
      </div>
    </div>
  );
}