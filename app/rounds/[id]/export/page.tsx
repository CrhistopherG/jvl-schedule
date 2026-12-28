import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import RoundExport from "@/components/RoundExport";
import { createClient } from "@/lib/supabase/server";

export default async function ExportPage({
  params,
}: PageProps<"/rounds/[id]/export">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const [{ data: round }, { data: isAdmin }] = await Promise.all([
    supabase.from("rounds").select("id, name").eq("id", id).maybeSingle(),
    supabase.rpc("is_admin"),
  ]);
  if (!round) notFound();

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <Link
          href={isAdmin ? `/admin/rounds/${round.id}` : "/"}
          className="muted"
        >
          ← {round.name}
        </Link>
        <h1 className="page-title">Export image</h1>
        <p className="muted">
          Download an image with all the matches, times and results of this
          round to share on Discord.
        </p>
      </div>
      <section className="card">
        <RoundExport roundId={round.id} />
      </section>
    </div>
  );
}
