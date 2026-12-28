import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { logoUrl, teamInitials } from "@/lib/logos";
import type { Match, Round } from "@/lib/matches";
import { scoreMatch, type Result } from "@/lib/results";

export type ImageTeam = { id: string; name: string; logo_path: string | null };

const CARD_HEIGHT = 112;
const GAP = 16;
const WIN_COLOR = "#6ee7b7";
const LOSS_COLOR = "#a1a1aa";

const STATUS_COLORS = {
  scheduled: { backgroundColor: "#064e3b", color: "#6ee7b7" },
  expired: { backgroundColor: "#450a0a", color: "#fca5a5" },
  pending: { backgroundColor: "#27272a", color: "#d4d4d8" },
  finished: { backgroundColor: "#f4f4f5", color: "#18181b" },
};

const toDataUrl = (png: Buffer) =>
  `data:image/png;base64,${png.toString("base64")}`;

async function loadTeamLogo(path: string | null) {
  const url = logoUrl(path);
  if (!url) return null;
  try {
    const response = await fetch(url);
    const file = Buffer.from(await response.arrayBuffer());
    return file.toString("latin1", 1, 4) === "PNG" ? toDataUrl(file) : null;
  } catch {
    return null;
  }
}

function Team({
  name,
  logo,
  logoOnRight = false,
  color = "#f4f4f5",
}: {
  name: string;
  logo?: string | null;
  logoOnRight?: boolean;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: logoOnRight ? "row-reverse" : "row",
        alignItems: "center",
        gap: 12,
        minWidth: 0,
        flexShrink: 1,
      }}
    >
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt=""
          width={48}
          height={48}
          style={{
            flexShrink: 0,
            borderRadius: 48,
            backgroundColor: "#27272a",
          }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 48,
            height: 48,
            borderRadius: 48,
            backgroundColor: "#17824c",
            fontSize: 18,
          }}
        >
          {teamInitials(name)}
        </div>
      )}
      <div
        style={{
          minWidth: 0,
          maxWidth: 230,
          flexShrink: 1,
          fontSize: 22,
          color,
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
        }}
      >
        {name}
      </div>
    </div>
  );
}

function SetScores({ result }: { result: Result }) {
  return (
    <div style={{ display: "flex", gap: 14, fontSize: 17 }}>
      {result.home_points.map((home, index) => {
        const away = result.away_points[index];
        return (
          <div key={index} style={{ display: "flex", gap: 4 }}>
            <span style={{ color: home > away ? WIN_COLOR : LOSS_COLOR }}>
              {home}
            </span>
            <span style={{ color: "#71717a" }}>–</span>
            <span style={{ color: away > home ? WIN_COLOR : LOSS_COLOR }}>
              {away}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export async function renderRoundImage({
  round,
  matches,
  teams,
  timeZone,
  now,
}: {
  round: Round;
  matches: Match[];
  teams: ImageTeam[];
  timeZone: string;
  now: number;
}) {
  const logo = await readFile(join(process.cwd(), "public/jvl-logo.png"));
  const playing = new Set(
    matches.flatMap((match) => [match.home_team_id, match.away_team_id]),
  );
  const teamById = new Map(
    await Promise.all(
      teams
        .filter((team) => playing.has(team.id))
        .map(async (team) => {
          const teamLogo = await loadTeamLogo(team.logo_path);
          return [team.id, { name: team.name, logo: teamLogo }] as const;
        }),
    ),
  );
  const isExpired = now > new Date(round.deadline).getTime();

  const sorted = [...matches].sort((a, b) =>
    (a.scheduled_at ?? "9999").localeCompare(b.scheduled_at ?? "9999"),
  );

  const formatDay = (value: string) =>
    new Date(value).toLocaleString("en", {
      timeZone,
      day: "numeric",
      month: "short",
    });
  const formatTime = (value: string) =>
    new Date(value).toLocaleString("en", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "shortOffset",
    });

  const rows = Math.max(1, Math.ceil(sorted.length / 2));

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: 40,
        backgroundColor: "#09090b",
        color: "#f4f4f5",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          marginBottom: 32,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={toDataUrl(logo)} alt="" width={110} height={110} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "flex", fontSize: 22, color: "#a1a1aa" }}>
            JVL
            <span style={{ marginLeft: 6, color: "#1f9a5b" }}>Schedule</span>
          </div>
          <div
            style={{
              maxWidth: 980,
              fontSize: 48,
              overflow: "hidden",
              whiteSpace: "nowrap",
              textOverflow: "ellipsis",
            }}
          >
            {round.name}
          </div>
          <div style={{ display: "flex", fontSize: 20, color: "#a1a1aa" }}>
            {`${formatDay(round.starts_at)} – ${formatDay(round.ends_at)} · Times in ${timeZone.replaceAll("_", " ")}`}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: GAP }}>
        {sorted.length === 0 && (
          <div style={{ fontSize: 24, color: "#a1a1aa" }}>
            This round has no matches yet.
          </div>
        )}
        {sorted.map((match) => {
          const home = teamById.get(match.home_team_id);
          const away = teamById.get(match.away_team_id);
          const { result } = match;
          const score = result && scoreMatch(result);
          const teamColor = (side: "home" | "away") =>
            !score ? undefined : score.winner === side ? WIN_COLOR : LOSS_COLOR;
          const status = result
            ? "finished"
            : match.scheduled_at
              ? "scheduled"
              : isExpired
                ? "expired"
                : "pending";
          const label = result
            ? result.forfeit === "both"
              ? "Double forfeit"
              : result.forfeit
                ? "Forfeit"
                : "Final"
            : match.scheduled_at
              ? formatTime(match.scheduled_at)
              : isExpired
                ? "Not agreed"
                : "Pending";

          return (
            <div
              key={match.id}
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                gap: 8,
                width: 552,
                height: CARD_HEIGHT,
                padding: "0 20px",
                border: "1px solid #27272a",
                borderRadius: 20,
                backgroundColor: "#18181b",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 16,
                }}
              >
                <Team
                  name={home?.name ?? "?"}
                  logo={home?.logo}
                  color={teamColor("home")}
                />
                {score?.winner ? (
                  <div style={{ display: "flex", flexShrink: 0, fontSize: 28 }}>
                    {`${score.sets.home}–${score.sets.away}`}
                  </div>
                ) : (
                  <div
                    style={{ flexShrink: 0, fontSize: 16, color: "#71717a" }}
                  >
                    VS
                  </div>
                )}
                <Team
                  name={away?.name ?? "?"}
                  logo={away?.logo}
                  color={teamColor("away")}
                  logoOnRight
                />
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    padding: "3px 12px",
                    borderRadius: 20,
                    fontSize: 15,
                    ...STATUS_COLORS[status],
                  }}
                >
                  {label}
                </div>
                {result && result.home_points.length > 0 && (
                  <SetScores result={result} />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>,
    { width: 1200, height: 222 + rows * (CARD_HEIGHT + GAP) - GAP },
  );
}
