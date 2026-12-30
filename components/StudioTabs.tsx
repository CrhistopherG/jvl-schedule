"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/card-studio", title: "Library" },
  { href: "/card-studio/packs", title: "Packs" },
  { href: "/card-studio/settings", title: "Settings" },
];

export default function StudioTabs() {
  const pathname = usePathname();
  const active =
    TABS.slice(1).find((tab) => pathname.startsWith(tab.href))?.href ??
    "/card-studio";

  return (
    <nav
      aria-label="Card sections"
      className="flex gap-6 border-b border-zinc-200 text-sm font-semibold dark:border-zinc-800"
    >
      {TABS.map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === href ? "page" : undefined}
          className={`-mb-px border-b-2 px-1 pb-2 transition ${
            active === href
              ? "border-primary"
              : "border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}