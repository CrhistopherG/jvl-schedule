import TeamLogo from "@/components/TeamLogo";
import { standingZone, type Cutoffs, type Standing } from "@/lib/standings";

const ZONES = {
  qualified: {
    label: "Qualified",
    badge:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    border: "border-l-emerald-500",
  },
  playIn: {
    label: "Play-ins",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    border: "border-l-amber-400",
  },
  eliminated: {
    label: "Eliminated",
    badge: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
    border: "border-l-red-500",
  },
};

const COLUMNS = [
  { label: "MP", title: "Matches played" },
  { label: "W", title: "Wins" },
  { label: "L", title: "Losses" },
  { label: "SW", title: "Sets won" },
  { label: "SL", title: "Sets lost" },
  { label: "Diff", title: "Point difference in the last match" },
  { label: "Pts", title: "League points" },
];

export default function StandingsTable({
  standings,
  cutoffs,
}: {
  standings: Standing[];
  cutoffs: Cutoffs;
}) {
  const rows = standings.map((team, index) => ({
    ...team,
    position: index + 1,
    zone: standingZone(index + 1, cutoffs),
  }));

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2">
        {(["qualified", "playIn", "eliminated"] as const).map((zone) => {
          const positions = rows.filter((row) => row.zone === zone);
          if (!positions.length) return null;
          const first = positions[0].position;
          const last = positions[positions.length - 1].position;

          return (
            <li key={zone} className={`badge ${ZONES[zone].badge}`}>
              {ZONES[zone].label} {first === last ? first : `${first}–${last}`}
            </li>
          );
        })}
      </ul>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-center text-xs tabular-nums sm:text-sm">
          <thead className="text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="px-1.5 py-3 font-medium sm:px-4">#</th>
              <th className="px-1 py-3 text-left font-medium sm:px-3">Team</th>
              {COLUMNS.map(({ label, title }) => (
                <th key={label} className="px-1 py-3 font-medium sm:px-3">
                  <abbr title={title} className="no-underline">
                    {label}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((team) => (
              <tr
                key={team.id}
                className="border-t border-zinc-200 dark:border-zinc-800"
              >
                <td
                  className={`border-l-4 px-1.5 py-3 font-semibold sm:px-4 ${ZONES[team.zone].border}`}
                >
                  {team.position}
                </td>
                <th className="px-1 py-3 text-left font-semibold sm:px-3">
                  <span className="flex items-center gap-3">
                    <span className="hidden sm:inline-flex">
                      <TeamLogo
                        name={team.name}
                        path={team.logo_path}
                        size={32}
                      />
                    </span>
                    <span className="wrap-anywhere">{team.name}</span>
                  </span>
                </th>
                <td className="px-1 sm:px-3">{team.played}</td>
                <td className="px-1 sm:px-3">{team.wins}</td>
                <td className="px-1 sm:px-3">{team.losses}</td>
                <td className="px-1 sm:px-3">{team.setsWon}</td>
                <td className="px-1 sm:px-3">{team.setsLost}</td>
                <td className="px-1 sm:px-3">
                  {team.difference > 0 && "+"}
                  {team.difference}
                </td>
                <td className="px-1.5 font-bold sm:px-4">
                  {team.points.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}