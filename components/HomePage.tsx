import Image from "next/image";
import LoginButton from "@/components/LoginButton";

const steps = [
  {
    title: "Mark your availability",
    text: "Each player selects the hours they can play for their next match.",
  },
  {
    title: "Compare both teams",
    text: "The site finds the times when both teams have at least 6 players.",
  },
  {
    title: "Agree in one click",
    text: "Captains accept a suggested time and the match is scheduled.",
  },
];

export default function HomePage({ error }: { error: boolean }) {
  return (
    <div className="flex flex-col items-center gap-14 py-6 sm:py-12">
      <div className="flex max-w-xl flex-col items-center gap-6 text-center">
        <Image
          src="/jvl-logo.png"
          alt="JVL"
          width={144}
          height={144}
          loading="eager"
          className="size-28 drop-shadow-xl sm:size-36"
        />
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">
          Schedule your matches without chasing anyone
        </h1>
        <p className="text-lg text-pretty text-zinc-600 dark:text-zinc-400">
          Each player marks when they can play and JVL <span className="ms-1 text-primary">Schedule</span> suggests the best
          time for both teams.
        </p>
        <LoginButton large />
        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
            Couldn&apos;t sign in. Please try again.
          </p>
        )}
      </div>

      <ol className="grid w-full gap-4 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="card flex flex-col gap-3">
            <span className="flex size-9 items-center justify-center rounded-full bg-zinc-100 text-sm font-bold dark:bg-zinc-800">
              {index + 1}
            </span>
            <h2 className="section-title">{step.title}</h2>
            <p className="muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
