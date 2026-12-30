import Link from "next/link";
import CardImage from "@/components/CardImage";
import PackForm from "@/components/PackForm";
import { PACK_COLUMNS, type Pack } from "@/lib/cards";
import { requireStudioAdmin } from "@/lib/studio";
import { createClient } from "@/lib/supabase/server";

export default async function PacksPage() {
  await requireStudioAdmin();
  const supabase = await createClient();
  const [{ data: packs }, { data: packCards }] = await Promise.all([
    supabase
      .from("card_packs")
      .select(PACK_COLUMNS)
      .order("created_at")
      .overrideTypes<Pack[], { merge: false }>(),
    supabase.from("pack_cards").select("pack_id"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Packs</h1>
        <p className="muted">Open a pack to choose its cards and chances.</p>
      </div>
      <details className="card">
        <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
          + New pack
        </summary>
        <div className="mt-4">
          <PackForm />
        </div>
      </details>

      {!packs && (
        <p className="card muted">Could not load the packs. Try again.</p>
      )}
      {packs?.length === 0 && (
        <p className="card muted">No packs yet. Create the first one.</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {packs?.map((pack) => {
          const count =
            packCards?.filter((item) => item.pack_id === pack.id).length ?? 0;

          return (
            <li key={pack.id} className="min-w-0">
              <Link
                href={`/card-studio/packs/${pack.id}`}
                className="card flex h-full items-center gap-4 transition hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <span className="w-20 shrink-0">
                  <CardImage imageId={pack.image_id} alt="" />
                </span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-semibold wrap-break-word">
                    {pack.name}
                  </span>
                  <span className="muted wrap-break-word">
                    {pack.description}
                  </span>
                  <span className="muted">Cards to collect: {count}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}