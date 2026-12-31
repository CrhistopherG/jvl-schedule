import ActionForm from "@/components/ActionForm";
import InviteLink from "@/components/InviteLink";
import PlayerList from "@/components/PlayerList";
import LogoUploader from "@/components/LogoUploader";
import TeamLogo from "@/components/TeamLogo";
import { leaveTeam } from "@/app/team/actions";
import { createClient } from "@/lib/supabase/server";
import { getPlayers } from "@/lib/teams";
import GuestPlayers from "@/components/GuestPlayers";

export default async function TeamPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) {
    return <p className="card muted">Log in to see your team.</p>;
  }

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!membership) {
    return (
      <p className="card muted">
        You are not on a team yet. Ask your captain or an admin for an invite
        link or code.
      </p>
    );
  }

  const teamId = membership.team_id;
  const [{ data: team }, { data: canManage }, { data: code }, players] =
    await Promise.all([
      supabase
        .from("teams")
        .select("name, logo_path")
        .eq("id", teamId)
        .maybeSingle(),
      supabase.rpc("can_manage_team", { target_team: teamId }),
      supabase.rpc("team_invite_code", { target_team: teamId }),
      getPlayers(teamId),
    ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-4">
          <TeamLogo name={team?.name ?? ""} path={team?.logo_path} size={64} />
          <h1 className="page-title">{team?.name}</h1>
          <span className="badge text-white bg-mist-600">
            {players.length} {players.length === 1 ? "player" : "players"}
          </span>
        </div>
      </div>
      {canManage && team && (
        <LogoUploader teamId={teamId} name={team.name} path={team.logo_path} />
      )}
      {code && <InviteLink teamId={teamId} code={code} />}
      <PlayerList
        teamId={teamId}
        players={players}
        userId={userId}
        canManage={Boolean(canManage)}
      />
      {canManage && <GuestPlayers teamId={teamId} />}
      <ActionForm
        action={leaveTeam}
        confirm="Are you sure you want to leave the team?"
      >
        <button className="btn-danger">Leave team</button>
      </ActionForm>
    </div>
  );
}
