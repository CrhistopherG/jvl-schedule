import { redirect } from "next/navigation";
import DisplayNameForm from "@/components/DisplayNameForm";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (!userId) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", userId)
    .maybeSingle();

  return (
    <div className="mx-auto max-w-md">
      <h1 className="page-title">
        {profile?.display_name ? "Profile" : "Choose your in-game name"}
      </h1>
      <p className="mt-1 muted">Discord: {profile?.username}</p>
      <DisplayNameForm
        currentName={profile?.display_name ?? profile?.username ?? ""}
      />
    </div>
  );
}