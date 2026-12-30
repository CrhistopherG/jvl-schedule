import { addGuest, removeGuest, replaceGuestLink } from "@/app/team/actions";
import ActionForm from "@/components/ActionForm";
import CopyLink from "@/components/CopyLink";
import type { GuestLink } from "@/lib/guests";
import { createClient } from "@/lib/supabase/server";

export default async function GuestPlayers({ teamId }: { teamId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("guest_links", { target_team: teamId });
  const guests = (data as GuestLink[] | null) ?? [];

  return (
    <section className="card flex flex-col gap-4">
      <div>
        <h2 className="section-title">
          Players without an account ({guests.length})
        </h2>
        <p className="mt-1 muted">
          For players who can&apos;t sign in with Discord. Send each one their
          own link to mark their availability. Remove them from here if they
          join the team with Discord later.
        </p>
      </div>
      <ActionForm
        key={guests.length}
        action={addGuest}
        className="flex flex-wrap gap-2"
      >
        <input type="hidden" name="team_id" value={teamId} />
        <input
          name="name"
          aria-label="Player name"
          placeholder="Player name"
          required
          minLength={2}
          maxLength={32}
          className="input grow basis-40 sm:max-w-72"
        />
        <button className="btn">Add player</button>
      </ActionForm>
      {guests.length > 0 && (
        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {guests.map((guest) => (
            <li
              key={guest.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
            >
              <span className="min-w-0 wrap-break-word">{guest.name}</span>
              <span className="flex flex-wrap items-center gap-4">
                <CopyLink
                  key={guest.token}
                  path={`/availability/${guest.token}`}
                  showPath={false}
                />
                <ActionForm
                  action={replaceGuestLink}
                  confirm={`${guest.name}'s current link will stop working. Continue?`}
                >
                  <input type="hidden" name="guest_id" value={guest.id} />
                  <button className="cursor-pointer muted hover:underline">
                    New link
                  </button>
                </ActionForm>
                <ActionForm
                  action={removeGuest}
                  confirm={`Remove ${guest.name}? Their availability will be deleted too.`}
                >
                  <input type="hidden" name="guest_id" value={guest.id} />
                  <button className="cursor-pointer text-sm text-red-600 hover:underline">
                    Remove
                  </button>
                </ActionForm>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
