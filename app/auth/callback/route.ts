import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Si venía de una invitación, regresa a ella
      if (next?.startsWith("/join/")) {
        return NextResponse.redirect(new URL(next, request.url));
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", data.user.id)
        .maybeSingle();

      const needsName = profile && !profile.display_name;
      return NextResponse.redirect(
        new URL(needsName ? "/profile" : "/", request.url),
      );
    }
  }

  return NextResponse.redirect(new URL("/?error=auth", request.url));
}