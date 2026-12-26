import Image from "next/image";
import HomePage from "@/components/HomePage";
import JoinTeamForm from "@/components/JoinTeamForm";
import { createClient } from "@/lib/supabase/server";
import TeamLogo from "@/components/TeamLogo";

export default async function Home({ searchParams }: PageProps<"/">) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;

  if (!userId) return <HomePage error={Boolean(error)} />;

  const { data: membership } = await supabase
    .from("team_members")
    .select("team_id")
    .eq("profile_id", userId)
    .maybeSingle();

  if (!membership) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
        <Image src="/jvl-logo.png" alt="" width={80} height={80} />
        <h1 className="page-title">You&apos;re not on a team yet</h1>
        <p className="muted">
          Ask your captain for the invite link and open it, or paste the code
          here.
        </p>
        <JoinTeamForm />
      </div>
    );
  }

  const { data: team } = await supabase
    .from("teams")
    .select("name, logo_path")
    .eq("id", membership.team_id)
    .maybeSingle();

  return (
    <>
      <div className="flex items-center gap-4">
        <TeamLogo name={team?.name ?? ""} path={team?.logo_path} size={64} />
        <div>
          <p className="muted">Your matches by round</p>
          <h1 className="page-title">{team?.name}</h1>
        </div>
      </div>
      <p className="mt-6 card muted">
        There are no matches assigned to your team yet.
      </p>
    </>
  );
}
