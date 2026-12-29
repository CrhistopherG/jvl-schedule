import type { StaffMember } from "@/lib/staff";
import { needsServer, streamSite } from "@/lib/streams";

export default function StreamLinks({
  staff,
  isFinished,
}: {
  staff: StaffMember[];
  isFinished: boolean;
}) {
  const streams = staff.flatMap((person) => {
    const site = person.streamUrl && streamSite(person.streamUrl);
    if (!person.streamUrl || !site) return [];
    if (isFinished && site === "Discord") return [];
    return { id: person.id, name: person.name, url: person.streamUrl, site };
  });
  if (streams.length === 0) return null;

  return (
    <section className="card flex flex-col gap-4">
      <h2 className="section-title">
        {isFinished ? "Watch the replay" : "Watch the match"}
      </h2>
      <ul className="flex flex-wrap gap-x-6 gap-y-4">
        {streams.map(({ id, name, url, site }) => (
          <li key={id} className="flex max-w-full flex-col gap-1.5">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn self-start"
            >
              {isFinished ? "Replay" : "Watch"} on {site}
            </a>
            <span className="truncate muted">By {name}</span>
            {needsServer(url) && (
              <span className="muted">
                You need to be in the Discord server to watch.
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}