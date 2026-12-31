import Link from "next/link";
import { redirect } from "next/navigation";
import CreateTeamForm from "@/components/CreateTeamForm";
import TeamLogo from "@/components/TeamLogo";
import { createClient } from "@/lib/supabase/server";

export default async function AdminTeamsPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const { data: teams } = await supabase
    .from("teams")
    .select("id, name, logo_path")
    .order("name");

  const { data: members } = await supabase
    .from("team_members")
    .select("team_id");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Teams ({teams?.length ?? 0})</h1>
        <p className="muted">
          Open a team to manage its players, logo and invite link.
        </p>
      </div>
      <details className="card">
        <summary className="cursor-pointer list-none font-medium [&::-webkit-details-marker]:hidden">
          + New team
        </summary>
        <CreateTeamForm />
      </details>
      {teams?.length === 0 && <p className="muted">No teams created yet.</p>}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams?.map((team) => {
          const count =
            members?.filter((member) => member.team_id === team.id).length ?? 0;

          return (
            <li key={team.id} className="min-w-0">
              <Link
                href={`/admin/teams/${team.id}`}
                className="card flex items-center gap-3 font-medium transition hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <TeamLogo name={team.name} path={team.logo_path} />
                <span className="min-w-0 wrap-break-word">{team.name}</span>
                <span className="ml-auto badge shrink-0 bg-mist-600 text-white">
                  {count} {count === 1 ? "player" : "players"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
