import {
  deleteResult,
  saveForfeit,
  saveResult,
} from "@/app/matches/actions";
import ActionForm from "@/components/ActionForm";
import type { Result } from "@/lib/results";

export default function ResultForm({
  matchId,
  homeName,
  awayName,
  result,
  hasStarted,
}: {
  matchId: string;
  homeName: string;
  awayName: string;
  result: Result | null;
  hasStarted: boolean;
}) {
  return (
    <section className="card flex flex-col gap-5">
      <h2 className="section-title">
        {result ? "Edit result" : "Enter result"}
      </h2>

      {hasStarted ? (
        <ActionForm
          key={JSON.stringify(result)}
          action={saveResult}
          className="flex flex-col items-start gap-3"
        >
          <input type="hidden" name="match_id" value={matchId} />
          <div className="grid w-full max-w-md grid-cols-[auto_1fr_1fr] items-center gap-x-3 gap-y-2 text-sm">
            <span />
            <span className="truncate font-medium">{homeName}</span>
            <span className="truncate font-medium">{awayName}</span>
            {[1, 2, 3].map((set) => (
              <div key={set} className="contents">
                <span className="muted">Set {set}</span>
                {(["home", "away"] as const).map((side) => (
                  <input
                    key={side}
                    type="number"
                    name={`${side}_${set}`}
                    aria-label={`Set ${set}, ${
                      side === "home" ? homeName : awayName
                    }`}
                    min={0}
                    max={99}
                    required={set < 3}
                    placeholder={set === 3 ? "If played" : undefined}
                    defaultValue={result?.[`${side}_points`][set - 1]}
                    className="input"
                  />
                ))}
              </div>
            ))}
          </div>
          <button className="btn">Save score</button>
        </ActionForm>
      ) : (
        <p className="muted">
          You can enter the score once the match has a time and has started.
        </p>
      )}

      <ActionForm
        action={saveForfeit}
        confirm="Save this match as a forfeit?"
        className="flex flex-wrap items-end gap-2 border-t border-zinc-200 pt-5 dark:border-zinc-800"
      >
        <input type="hidden" name="match_id" value={matchId} />
        <label className="label">
          Forfeit: who didn&apos;t show up?
          <select name="absent" required className="input">
            <option value="">Choose</option>
            <option value="home">{homeName}</option>
            <option value="away">{awayName}</option>
            <option value="both">Both teams</option>
          </select>
        </label>
        <button className="btn-secondary">Save forfeit</button>
      </ActionForm>

      {result && (
        <ActionForm
          action={deleteResult}
          confirm="Delete this result? The match will have no score."
        >
          <input type="hidden" name="match_id" value={matchId} />
          <button className="btn-danger">Delete result</button>
        </ActionForm>
      )}
    </section>
  );
}