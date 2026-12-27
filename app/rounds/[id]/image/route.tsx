import type { NextRequest } from "next/server";
import {
  MATCH_COLUMNS,
  ROUND_COLUMNS,
  currentTime,
  type Match,
  type Round,
} from "@/lib/matches";
import { renderRoundImage } from "@/lib/roundImage";
import { createClient } from "@/lib/supabase/server";

// Usa UTC si la zona horaria no existe
function validTimeZone(timeZone: string | null) {
  try {
    return new Intl.DateTimeFormat("en", {
      timeZone: timeZone ?? "UTC",
    }).resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/rounds/[id]/image">,
) {
  const { id } = await params;
  const { searchParams } = request.nextUrl;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return new Response("Unauthorized", { status: 401 });

  const [{ data: round }, { data: matches }, { data: teams }] =
    await Promise.all([
      supabase
        .from("rounds")
        .select(ROUND_COLUMNS)
        .eq("id", id)
        .maybeSingle<Round>(),
      supabase
        .from("matches")
        .select(MATCH_COLUMNS)
        .eq("round_id", id)
        .order("created_at")
        .overrideTypes<Match[], { merge: false }>(),
      supabase.from("teams").select("id, name, logo_path"),
    ]);
  if (!round || !matches || !teams) {
    return new Response("Not found", { status: 404 });
  }

  const image = await renderRoundImage({
    round,
    matches,
    teams,
    timeZone: validTimeZone(searchParams.get("tz")),
    now: await currentTime(),
  });

  image.headers.set("Cache-Control", "private, no-store");
  if (searchParams.has("download")) {
    const name = round.name.replace(/[^\w-]+/g, "-").toLowerCase();
    image.headers.set(
      "Content-Disposition",
      `attachment; filename="jvl-${name}.png"`,
    );
  }
  return image;
}