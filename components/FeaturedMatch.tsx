import { setFeatured } from "@/app/staff/actions";
import ActionForm from "@/components/ActionForm";

export default function FeaturedMatch({
  matchId,
  isFeatured,
  canEdit,
}: {
  matchId: string;
  isFeatured: boolean;
  canEdit: boolean;
}) {
  if (!canEdit) {
    return isFeatured ? (
      <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        ★ Featured
      </span>
    ) : null;
  }

  return (
    <ActionForm action={setFeatured}>
      <input type="hidden" name="match_id" value={matchId} />
      <input type="hidden" name="featured" value={String(!isFeatured)} />
      <button
        aria-pressed={isFeatured}
        title={isFeatured ? "Remove from featured" : "Mark as featured"}
        className={`badge cursor-pointer transition ${
          isFeatured
            ? "bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:hover:bg-amber-900"
            : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
        }`}
      >
        {isFeatured ? "★ Featured" : "☆ Feature this match"}
      </button>
    </ActionForm>
  );
}