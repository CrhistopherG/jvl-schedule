import { redirect } from "next/navigation";
import SeasonManager from "@/components/SeasonManager";
import { SEASON_COLUMNS, type Season } from "@/lib/seasons";
import { createClient } from "@/lib/supabase/server";

export default async function AdminSeasonsPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [{ data: seasons }, { data: rounds }] = await Promise.all([
    supabase
      .from("seasons")
      .select(SEASON_COLUMNS)
      .order("created_at", { ascending: false })
      .overrideTypes<Season[], { merge: false }>(),
    supabase.from("rounds").select("season_id"),
  ]);

  return (
    <SeasonManager
      seasons={seasons ?? []}
      usedSeasons={new Set(rounds?.map((round) => round.season_id))}
    />
  );
}
