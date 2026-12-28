import { setStream } from "@/app/staff/actions";
import ActionForm from "@/components/ActionForm";
import type { StaffMember } from "@/lib/staff";
import { streamSite } from "@/lib/streams";

export default function StreamForm({
  matchId,
  person,
  isMe,
  isAdmin,
}: {
  matchId: string;
  person: StaffMember;
  isMe: boolean;
  isAdmin: boolean;
}) {
  const url = person.streamUrl;
  if (!isMe && !isAdmin) return null;

  return (
    <div className="flex flex-col gap-2">
      {isMe && (
        <ActionForm
          key={url}
          action={setStream}
          className="flex flex-wrap items-end gap-2"
        >
          <input type="hidden" name="match_id" value={matchId} />
          <input type="hidden" name="profile_id" value={person.id} />
          <label className="label flex-1">
            Your stream link
            <input
              name="url"
              defaultValue={url ?? ""}
              required
              maxLength={300}
              placeholder="Discord, Twitch or YouTube"
              className="input w-full"
            />
          </label>
          <button className="btn-secondary">Save</button>
        </ActionForm>
      )}
      {url && (
        <div className="flex items-center gap-3 text-sm">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4"
          >
            {streamSite(url) ?? "Stream"} link
          </a>
          <ActionForm action={setStream} confirm="Remove this stream link?">
            <input type="hidden" name="match_id" value={matchId} />
            <input type="hidden" name="profile_id" value={person.id} />
            <button className="cursor-pointer font-medium text-red-700 hover:underline dark:text-red-400">
              Remove link
            </button>
          </ActionForm>
        </div>
      )}
    </div>
  );
}