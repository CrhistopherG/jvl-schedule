import ActionForm from "./ActionForm";
import CopyLink from "./CopyLink";
import { regenerateInvite } from "@/app/team/actions";

export default function InviteLink({
  teamId,
  code,
}: {
  teamId: string;
  code: string;
}) {
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="section-title">Invite link</h2>
      <p className="muted">
        Share it with your players. Anyone with the link can join.
      </p>
      <CopyLink path={`/join/${code}`} />
      <ActionForm
        action={regenerateInvite}
        confirm="The current link will stop working. Continue?"
      >
        <input type="hidden" name="team_id" value={teamId} />
        <button className="cursor-pointer muted underline">
          Generate a new link
        </button>
      </ActionForm>
    </section>
  );
}