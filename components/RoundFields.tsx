import DateTimeField from "./DateTimeField";
import type { Round } from "@/lib/matches";

export default function RoundFields({ round }: { round?: Round }) {
  return (
    <>
      <label className="label sm:col-span-2">
        Name
        <input
          name="name"
          defaultValue={round?.name}
          placeholder="Round 1"
          required
          maxLength={40}
          className="input"
        />
      </label>
      <DateTimeField
        name="starts_at"
        label="Playable from"
        defaultValue={round?.starts_at}
      />
      <DateTimeField
        name="ends_at"
        label="Playable until"
        defaultValue={round?.ends_at}
      />
      <DateTimeField
        name="deadline"
        label="Deadline to schedule"
        defaultValue={round?.deadline}
      />
    </>
  );
}