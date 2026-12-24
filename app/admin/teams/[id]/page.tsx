import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import CaptainForm from "@/components/CaptainForm";
import CopyLink from "@/components/CopyLink";
import { createClient } from "@/lib/supabase/server";

export default async function AdminTeamPage({
  params,
}: PageProps<"/admin/teams/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [{ data: team }, { data: members }, { data: code }] =
    await Promise.all([
      supabase.from("teams").select("name").eq("id", id).maybeSingle(),
      supabase
        .from("team_members")
        .select("profile_id, role")
        .eq("team_id", id),
      supabase.rpc("team_invite_code", { target_team: id }),
    ]);
  if (!team) notFound();

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", members?.map((member) => member.profile_id) ?? []);

  const players = (profiles ?? [])
    .map((profile) => ({
      id: String(profile.id),
      name: String(profile.display_name ?? profile.username),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const captainId =
    members?.find((member) => member.role === "captain")?.profile_id ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin" className="muted">
          ← Back to admin
        </Link>
        <h1 className="page-title">{team.name}</h1>
      </div>

      <section className="card flex flex-col gap-3">
        <h2 className="section-title">Invite link</h2>
        {code && <CopyLink path={`/join/${code}`} />}
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="section-title">Captain</h2>
        <CaptainForm teamId={id} captainId={captainId} players={players} />
      </section>

      <section className="card">
        <h2 className="section-title">Players ({players.length})</h2>
        <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
          {players.map((player) => (
            <li key={player.id} className="py-2">
              {player.name}
              {player.id === captainId && (
                <span className="ml-2 muted">Captain</span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}