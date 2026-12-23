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
    <>
      <h1 className="text-2xl font-bold">
        {profile?.display_name ? "Profile" : "Choose your in-game name"}
      </h1>
      <p className="text-zinc-500">Discord: {profile?.username}</p>
      <DisplayNameForm
        currentName={profile?.display_name ?? profile?.username ?? ""}
      />
    </>
  );
}
