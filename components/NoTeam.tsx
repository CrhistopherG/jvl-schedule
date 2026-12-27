import Image from "next/image";
import JoinTeamForm from "@/components/JoinTeamForm";

export default function NoTeam() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-10 text-center">
      <Image src="/jvl-logo.png" alt="" width={80} height={80} />
      <h1 className="page-title">You&apos;re not on a team yet</h1>
      <p className="muted">
        Ask your captain for the invite link and open it, or paste the code
        here.
      </p>
      <JoinTeamForm />
    </div>
  );
}