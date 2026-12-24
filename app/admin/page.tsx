import { redirect } from "next/navigation";
import CreateTeamForm from "@/components/CreateTeamForm";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const { data: teams } = await supabase
    .from("teams")
    .select("id, name")
    .order("name");

  return (
    <>
      <h1 className="page-title">Admin</h1>

      <h2 className="mt-8 section-title">Teams ({teams?.length ?? 0})</h2>
      <CreateTeamForm />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {teams?.map((team) => (
          <li key={team.id} className="card font-medium">
            {team.name}
          </li>
        ))}
      </ul>
    </>
  );
}