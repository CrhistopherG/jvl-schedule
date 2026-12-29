import Link from "next/link";
import { redirect } from "next/navigation";
import { createRound } from "@/app/admin/rounds/actions";
import ActionForm from "@/components/ActionForm";
import LocalTime from "@/components/LocalTime";
import RoundFields from "@/components/RoundFields";
import { ROUND_COLUMNS, type Round } from "@/lib/matches";
import { SEASON_COLUMNS, type Season } from "@/lib/seasons";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [{ data: rounds }, { data: matches }, { data: seasons }] =
    await Promise.all([
      supabase
        .from("rounds")
        .select(ROUND_COLUMNS)
        .order("starts_at", { ascending: false })
        .overrideTypes<Round[], { merge: false }>(),
      supabase.from("matches").select("round_id, scheduled_at"),
      supabase
        .from("seasons")
        .select(SEASON_COLUMNS)
        .overrideTypes<Season[], { merge: false }>(),
    ]);
  const seasonNames = new Map(
    seasons?.map((season) => [season.id, season.name]),
  );
  const current = seasons?.find((season) => season.is_current);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Rounds</h1>
        {current && (
          <p className="muted">
            New rounds are added to{" "}
            <Link
              href="/admin/seasons"
              className="font-medium underline underline-offset-4"
            >
              {current.name}
            </Link>
            .
          </p>
        )}
      </div>
      <details className="card">
        <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
          + New round
        </summary>
        <ActionForm
          action={createRound}
          className="mt-4 grid gap-4 sm:grid-cols-2"
        >
          <RoundFields />
          <button className="btn self-end justify-self-start">
            Create round
          </button>
        </ActionForm>
      </details>

      {rounds?.length === 0 && <p className="muted">No rounds created yet.</p>}
      <ul className="flex flex-col gap-3">
        {rounds?.map((round) => {
          const roundMatches =
            matches?.filter((match) => match.round_id === round.id) ?? [];
          const scheduled = roundMatches.filter(
            (match) => match.scheduled_at,
          ).length;

          return (
            <li key={round.id}>
              <Link
                href={`/admin/rounds/${round.id}`}
                className="card flex flex-wrap items-center justify-between gap-2 transition hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <div>
                  <p className="font-medium">{round.name}</p>
                  <p className="muted">
                    {seasonNames.get(round.season_id)} ·{" "}
                    <LocalTime value={round.starts_at} format="date" /> –{" "}
                    <LocalTime value={round.ends_at} format="date" /> ·
                    Deadline: <LocalTime value={round.deadline} />
                  </p>
                </div>
                <span className="badge bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {scheduled}/{roundMatches.length} scheduled
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}