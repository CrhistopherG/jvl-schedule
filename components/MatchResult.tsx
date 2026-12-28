import LocalTime from "@/components/LocalTime";
import { resultLabel, scoreMatch, type Result } from "@/lib/results";

export default function MatchResult({
  result,
  homeName,
  awayName,
  playedAt,
}: {
  result: Result;
  homeName: string;
  awayName: string;
  playedAt: string | null;
}) {
  const { winner, sets, points } = scoreMatch(result);
  const rows = [
    { side: "home", name: homeName, scores: result.home_points },
    { side: "away", name: awayName, scores: result.away_points },
  ] as const;

  return (
    <section className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="section-title">{resultLabel(result)}</h2>
        {playedAt && (
          <p className="muted">
            <LocalTime value={playedAt} />
          </p>
        )}
      </div>
      <table className="w-full table-fixed text-center text-sm tabular-nums">
        <thead className="text-zinc-500 dark:text-zinc-400">
          <tr>
            <th className="w-2/5 pb-2 text-left font-medium">Team</th>
            {result.home_points.map((_, index) => (
              <th key={index} className="pb-2 font-medium">
                S{index + 1}
              </th>
            ))}
            <th className="pb-2 font-medium">Sets</th>
            <th className="pb-2 font-medium">Pts</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ side, name, scores }, row) => (
            <tr
              key={side}
              className="border-t border-zinc-200 dark:border-zinc-800"
            >
              <th
                className={`py-3 pr-2 text-left wrap-break-word ${
                  winner === side ? "font-bold" : "font-medium"
                }`}
              >
                {name}
                {winner === side && (
                  <span className="ml-2 text-xs text-emerald-700 dark:text-emerald-300">
                    Winner
                  </span>
                )}
              </th>
              {scores.map((score, index) => (
                <td
                  key={index}
                  className={
                    score > rows[1 - row].scores[index]
                      ? "font-bold text-emerald-700 dark:text-emerald-300"
                      : "text-zinc-500 dark:text-zinc-400"
                  }
                >
                  {score}
                </td>
              ))}
              <td className="font-semibold">{sets[side]}</td>
              <td className="font-semibold">{points[side].toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
