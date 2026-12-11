"use client";

import { usePathname } from "next/navigation";

import Link from "next/link";

export default function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      className={`hover:text-(--color-primary) hover:underline underline-offset-4 ${isActive ? "text-(--color-primary) underline underline-offset-4" : ""}`}
    >
      {children}
    </Link>
  );
}
