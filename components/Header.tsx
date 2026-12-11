import Image from "next/image";
import Link from "next/link";
import NavLink from "./NavLink";

export default function Header() {
  return (
    <header className="sticky w-full top-0 z-30 border-b border-zinc-200 bg-white/50 backdrop-blur dark:border-zinc-700 dark:bg-black/50">
      <div className="mx-auto flex max-w-5xl px-5 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
        <Link
          href="/"
          className="flex items-center font-bold justify-between gap-x-1 text-sm leading-6 text-zinc-900 dark:text-zinc-100"
        >
          <Image
            className="h-auto w-12"
            src="/jvl-logo.png"
            alt="JVL logo"
            width={50}
            height={50}
          />
          <span className="text-lg">
            JVL
            <span className="ms-1 text-(--color-primary)">Schedule</span>
          </span>
        </Link>
        <nav className="flex items-center gap-x-4 text-sm font-semibold leading-6 text-zinc-900 dark:text-zinc-100">
          <NavLink href="/games">Games</NavLink>
          <NavLink href="/team">Team</NavLink>
          <NavLink href="/admin">Admin</NavLink>
          <NavLink href="/profile">
            ZenCrhxs
          </NavLink>
          <button className="text-zinc-500">Sign out</button>
          <button
            aria-label="Cambiar a español"
            title="Cambiar a español"
            className="ml-1 rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium transition hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            🌐 Español
          </button>
        </nav>
      </div>
    </header>
  );
}
