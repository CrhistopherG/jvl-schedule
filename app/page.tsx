import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <header className="sticky w-full top-0 z-30 sm:px-5 border-b border-zinc-200 bg-white/50 backdrop-blur dark:border-zinc-700 dark:bg-black/50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
          <a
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
          </a>
          <nav className="flex items-center gap-x-4 text-sm font-semibold leading-6 text-zinc-900 dark:text-zinc-100">
            <a
              href="/games"
              className="hover:text-(--color-primary) hover:underline underline-offset-4"
            >
              Games
            </a>
            <a
              href="/team"
              className="hover:text-(--color-primary) hover:underline underline-offset-4"
            >
              Team
            </a>
            <a
              href="/admin"
              className="hover:text-(--color-primary) hover:underline underline-offset-4"
            >
              Admin
            </a>
            <a
              className="nav-link max-w-40 truncate text-zinc-500"
              href="/perfil"
            >
              ZenCrhxs
            </a>
            <button className="nav-link text-zinc-500">Sign out</button>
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
      <main className="flex flex-1 w-full flex-col items-center justify-between bg-white dark:bg-black sm:items-start"></main>
    </div>
  );
}
