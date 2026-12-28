import Link from "next/link";
import ActionForm from "@/components/ActionForm";
import CaptainForm from "@/components/CaptainForm";
import InviteLink from "@/components/InviteLink";
import PlayerList from "@/components/PlayerList";
import LogoUploader from "@/components/LogoUploader";
import { deleteTeam, renameTeam } from "@/app/admin/actions";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getPlayers } from "@/lib/teams";

export default async function AdminTeamPage({
  params,
}: PageProps<"/admin/teams/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/");

  const [{ data: team }, { data: code }, players] = await Promise.all([
    supabase.from("teams").select("name, logo_path").eq("id", id).maybeSingle(),
    supabase.rpc("team_invite_code", { target_team: id }),
    getPlayers(id),
  ]);
  if (!team) notFound();

  const captainId =
    players.find((player) => player.role === "captain")?.id ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin" className="muted">
          ← Back to admin
        </Link>
        <h1 className="page-title">{team.name}</h1>
      </div>

      <section className="card flex flex-col gap-4">
        <LogoUploader teamId={id} name={team.name} path={team.logo_path} />
        <h2 className="section-title">Details</h2>
        <ActionForm action={renameTeam} className="flex flex-wrap gap-2">
          <input type="hidden" name="team_id" value={id} />
          <input
            name="name"
            aria-label="Team name"
            defaultValue={team.name}
            required
            minLength={2}
            maxLength={40}
            className="input flex-1"
          />
          <button className="btn">Rename</button>
        </ActionForm>
        <CaptainForm teamId={id} captainId={captainId} players={players} />
      </section>

      {code && <InviteLink teamId={id} code={code} />}
      <PlayerList teamId={id} players={players} canManage />
      <ActionForm
        action={deleteTeam}
        confirm={`Delete ${team.name}? Its matches will be deleted too. This cannot be undone.`}
      >
        <input type="hidden" name="team_id" value={id} />
        <button className="btn-danger">Delete team</button>
      </ActionForm>
    </div>
  );
}
