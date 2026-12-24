import CreateTeamForm from "@/components/CreateTeamForm";
import Link from "next/link";
import TeamLogo from "@/components/TeamLogo";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const { data: teams } = await supabase
    .from("teams")
    .select("id, name, logo_path")
    .order("name");

  return (
    <>
      <h1 className="page-title">Admin</h1>

      <h2 className="mt-8 section-title">Teams ({teams?.length ?? 0})</h2>
      <CreateTeamForm />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams?.map((team) => (
          <li key={team.id}>
            <Link
              href={`/admin/teams/${team.id}`}
              className="card flex items-center gap-3 font-medium transition hover:border-zinc-400 dark:hover:border-zinc-600"
            >
              <TeamLogo name={team.name} path={team.logo_path} />
              {team.name}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
