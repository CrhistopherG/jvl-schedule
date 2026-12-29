import {
  createSeason,
  deleteSeason,
  setCurrentSeason,
} from "@/app/admin/seasons/actions";
import ActionForm from "@/components/ActionForm";
import type { Season } from "@/lib/seasons";

export default function SeasonManager({
  seasons,
  usedSeasons,
}: {
  seasons: Season[];
  usedSeasons: Set<string>;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="page-title">Seasons</h1>
      <p className="muted">New rounds are added to the current season.</p>
      <ul className="flex flex-col gap-3">
        {seasons.map((season) => (
          <li
            key={season.id}
            className="card flex flex-wrap items-center justify-between gap-3"
          >
            <p className="font-medium">{season.name}</p>
            {season.is_current ? (
              <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Current
              </span>
            ) : (
              <div className="flex flex-wrap gap-2">
                <ActionForm
                  action={setCurrentSeason}
                  confirm={`Make ${season.name} the current season? New rounds will be added to it.`}
                >
                  <input type="hidden" name="season_id" value={season.id} />
                  <button className="btn-secondary">Make current</button>
                </ActionForm>
                {!usedSeasons.has(season.id) && (
                  <ActionForm
                    action={deleteSeason}
                    confirm={`Delete ${season.name}?`}
                  >
                    <input type="hidden" name="season_id" value={season.id} />
                    <button className="btn-danger">Delete</button>
                  </ActionForm>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <ActionForm action={createSeason} className="flex flex-wrap gap-2">
        <input
          name="name"
          aria-label="Season name"
          placeholder="Season 2"
          required
          minLength={2}
          maxLength={40}
          className="input flex-1"
        />
        <button className="btn">Create season</button>
      </ActionForm>
    </section>
  );
}
