import CardMakers from "@/components/CardMakers";
import RarityEditor from "@/components/RarityEditor";
import { RARITY_COLUMNS, type Rarity } from "@/lib/cards";
import { requireStudioAdmin } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";

export default async function CardSettingsPage() {
  await requireStudioAdmin();
  const supabase = await createClient();
  const [{ data: rarities }, { data: cards }, { data: chances }] =
    await Promise.all([
      supabase
        .from("rarities")
        .select(RARITY_COLUMNS)
        .order("rank")
        .overrideTypes<Rarity[], { merge: false }>(),
      supabase.from("cards").select("rarity_id"),
      supabase.from("pack_chances").select("rarity_id"),
    ]);
  const usedRarities = new Set(
    [...(cards ?? []), ...(chances ?? [])].map((item) => item.rarity_id),
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="page-title">Card settings</h1>
      <section className="card flex flex-col gap-4">
        <div>
          <h2 className="section-title">Rarities</h2>
          <p className="muted">
            From the most common to the rarest. Each pack sets its own chances.
          </p>
        </div>
        {rarities ? (
          <RarityEditor rarities={rarities} usedRarities={[...usedRarities]} />
        ) : (
          <p className="muted">Could not load the rarities. Try again.</p>
        )}
      </section>
      <CardMakers />
    </div>
  );
}