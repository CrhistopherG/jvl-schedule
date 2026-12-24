import { createClient } from "@/lib/supabase/server";

export default async function TeamPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) {
    return <p className="card muted">Log in to see your team.</p>;
  }

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id, role")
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

  const { data: team } = await supabase
    .from("teams")
    .select("name")
    .eq("id", membership.team_id)
    .maybeSingle();

  return (
    <>
      <h1 className="page-title">{team?.name}</h1>
      <p className="muted">Your role: {membership.role}</p>
    </>
  );
}