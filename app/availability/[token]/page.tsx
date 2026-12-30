import type { Metadata } from "next";
import { saveGuestAvailability } from "@/app/availability/actions";
import AvailabilityGrid from "@/components/AvailabilityGrid";
import LocalTime from "@/components/LocalTime";
import { listSlots } from "@/lib/availability";
import type { GuestPage } from "@/lib/guests";
import { currentTime } from "@/lib/matches";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Mark your availability | JVL Schedule",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function GuestAvailabilityPage({
  params,
}: PageProps<"/availability/[token]">) {
  const { token } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("guest_page", {
    guest_token: token,
  });
  const guest = data as GuestPage | null;

  if (error) {
    return (
      <p className="py-16 text-center">
        Could not load your matches. Try again in a moment.
      </p>
    );
  }
  if (!guest) {
    return (
      <p className="py-16 text-center">
        This link is invalid or has been replaced. Ask your captain for a new
        one.
      </p>
    );
  }

  const now = await currentTime();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title wrap-break-word">Hi, {guest.name}</h1>
        <p className="muted">
          Mark when you can play for {guest.team}. This link is only for you, so
          don&apos;t share it.
        </p>
      </div>
      {guest.matches.length === 0 && (
        <p className="card muted">
          You have no upcoming matches. Keep this link for the next round.
        </p>
      )}
      {guest.matches.map((match) => {
        const slots = listSlots(match.starts_at, match.ends_at);
        const validSlots = new Set(slots);

        return (
          <section key={match.id} className="card flex flex-col gap-4">
            <div>
              <h2 className="section-title wrap-break-word">
                {guest.team} vs {match.opponent}
              </h2>
              <p className="muted">
                {match.round}
                {!match.scheduled_at && (
                  <>
                    {" "}
                    · Deadline: <LocalTime value={match.deadline} />
                  </>
                )}
              </p>
            </div>
            {match.scheduled_at ? (
              <p className="font-semibold">
                Match scheduled for <LocalTime value={match.scheduled_at} />
              </p>
            ) : (
              <AvailabilityGrid
                matchId={match.id}
                slots={slots}
                mine={match.slots
                  .map((slot) => new Date(slot).toISOString())
                  .filter((slot) => validSlots.has(slot))}
                canEdit
                now={now}
                onSave={saveGuestAvailability.bind(null, token)}
              />
            )}
          </section>
        );
      })}
    </div>
  );
}
