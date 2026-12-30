import Link from "next/link";
import { notFound } from "next/navigation";
import { deletePack } from "@/app/card-studio/actions";
import ActionForm from "@/components/ActionForm";
import PackCards from "@/components/PackCards";
import PackChances from "@/components/PackChances";
import PackForm from "@/components/PackForm";
import {
  PACK_COLUMNS,
  RARITY_COLUMNS,
  type Card,
  type Pack,
  type PackChance,
  type Rarity,
} from "@/lib/cards";
import { requireStudioAdmin } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";

export default async function PackPage({
  params,
}: PageProps<"/card-studio/packs/[id]">) {
  await requireStudioAdmin();
  const { id } = await params;
  const supabase = await createClient();
  const [
    { data: pack },
    { data: rarities },
    { data: chances },
    { data: cards },
    { data: packCards },
  ] = await Promise.all([
    supabase
      .from("card_packs")
      .select(PACK_COLUMNS)
      .eq("id", id)
      .maybeSingle<Pack>(),
    supabase
      .from("rarities")
      .select(RARITY_COLUMNS)
      .order("rank")
      .overrideTypes<Rarity[], { merge: false }>(),
    supabase
      .from("pack_chances")
      .select("rarity_id, chance")
      .eq("pack_id", id)
      .overrideTypes<PackChance[], { merge: false }>(),
    supabase
      .from("cards")
      .select("id, player_name, image_id, rarity_id, is_published")
      .order("player_name")
      .overrideTypes<
        Pick<
          Card,
          "id" | "player_name" | "image_id" | "rarity_id" | "is_published"
        >[],
        { merge: false }
      >(),
    supabase.from("pack_cards").select("card_id").eq("pack_id", id),
  ]);
  if (!pack) notFound();
  if (!rarities || !chances || !cards || !packCards) {
    return <p className="card muted">Could not load the pack. Try again.</p>;
  }

  const savedIds = packCards.map((item) => item.card_id as string);
  const cardCounts: Record<string, number> = {};
  for (const card of cards) {
    if (card.is_published && savedIds.includes(card.id)) {
      cardCounts[card.rarity_id] = (cardCounts[card.rarity_id] ?? 0) + 1;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <Link href="/card-studio/packs" className="muted">
          ← Back to packs
        </Link>
        <h1 className="page-title wrap-break-word">{pack.name}</h1>
        <p className="muted">
          Cards to collect: {savedIds.length} · Per pack: {pack.cards_per_pack}
        </p>
      </div>

      <details className="card">
        <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
          Edit pack
        </summary>
        <div className="mt-4">
          <PackForm pack={pack} />
        </div>
      </details>

      <section className="card flex flex-col gap-4">
        <div>
          <h2 className="section-title">Cards in this pack</h2>
          <p className="muted">
            A card can be in several packs. Drafts won&apos;t come out until
            they are published.
          </p>
        </div>
        {cards.length ? (
          <PackCards
            packId={id}
            cards={cards}
            rarities={rarities}
            savedIds={savedIds}
          />
        ) : (
          <p className="muted">
            Your library is empty.{" "}
            <Link href="/card-studio" className="font-medium underline">
              Add the first card
            </Link>
          </p>
        )}
      </section>

      <section className="card flex flex-col gap-4">
        <div>
          <h2 className="section-title">Chances</h2>
          <p className="muted">
            How likely each rarity is. Use 0 for rarities outside this pack.
          </p>
        </div>
        <PackChances
          packId={id}
          rarities={rarities}
          chances={chances}
          cardCounts={cardCounts}
        />
      </section>

      <ActionForm
        action={deletePack}
        confirm={`Delete ${pack.name}? Its cards stay in the library.`}
      >
        <input type="hidden" name="pack_id" value={id} />
        <button className="btn-danger">Delete pack</button>
      </ActionForm>
    </div>
  );
}