"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", title: "Rounds" },
  { href: "/admin/teams", title: "Teams" },
  { href: "/admin/staff", title: "Officials & Media" },
  { href: "/admin/seasons", title: "Seasons" },
  { href: "/card-studio", title: "Cards" },
];

export default function AdminTabs() {
  const pathname = usePathname();
  const active =
    TABS.find((tab) => tab.href !== "/admin" && pathname.startsWith(tab.href))
      ?.href ?? "/admin";

  return (
    <nav
      aria-label="Admin sections"
      className="grid grid-cols-2 gap-1 rounded-2xl border border-zinc-200 bg-zinc-100 p-1 sm:grid-cols-5 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {TABS.map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          aria-current={active === href ? "page" : undefined}
          className={`rounded-xl px-3 py-2 text-center text-sm font-semibold transition last:col-span-2 sm:last:col-span-1 ${
            active === href
              ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          }`}
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}
