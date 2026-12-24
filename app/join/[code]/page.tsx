import Link from "next/link";
import JoinTeamForm from "@/components/JoinTeamForm";
import LoginButton from "@/components/LoginButton";
import { createClient } from "@/lib/supabase/server";

export default async function JoinPage({ params }: PageProps<"/join/[code]">) {
  const { code } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="page-title">You&apos;ve been invited to a team</h1>
        <p className="muted">Sign in to join.</p>
        <LoginButton large next={`/join/${code}`} />
      </div>
    );
  }

  const { data: team } = await supabase
    .rpc("team_by_invite", { invite_code: code })
    .maybeSingle<{ id: string; name: string }>();

  if (!team) {
    return (
      <p className="py-16 text-center">
        This invite link is invalid or has been replaced.
      </p>
    );
  }

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("profile_id", userId)
    .maybeSingle();

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <h1 className="page-title">{team.name}</h1>
      {!membership && <JoinTeamForm code={code} />}
      {membership?.team_id === team.id && (
        <p className="muted">
          You&apos;re already on this team.{" "}
          <Link href="/team" className="underline">
            View my team
          </Link>
        </p>
      )}
      {membership && membership.team_id !== team.id && (
        <p className="muted">You&apos;re already on another team.</p>
      )}
    </div>
  );
}