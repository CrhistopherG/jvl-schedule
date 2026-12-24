import Image from "next/image";
import { logoUrl, teamInitials } from "@/lib/logos";

export default function TeamLogo({
  name,
  path,
  size = 40,
}: {
  name: string;
  path?: string | null;
  size?: number;
}) {
  const url = logoUrl(path);

  if (url) {
    return (
      <Image
        src={url}
        alt=""
        width={size}
        height={size}
        unoptimized
        className="shrink-0 rounded-full bg-zinc-900 object-cover ring-1 ring-zinc-300 dark:ring-zinc-700"
      />
    );
  }

  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-(--color-primary) font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {teamInitials(name)}
    </span>
  );
}