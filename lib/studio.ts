import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export const getStudioAccess = cache(async () => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin, is_card_maker")
    .eq("id", auth.claims.sub)
    .maybeSingle<{ is_admin: boolean; is_card_maker: boolean }>();
  if (!profile?.is_admin && !profile?.is_card_maker) redirect("/");

  return { isAdmin: profile.is_admin };
});

export async function requireStudioAdmin() {
  const { isAdmin } = await getStudioAccess();
  if (!isAdmin) redirect("/card-studio");
}