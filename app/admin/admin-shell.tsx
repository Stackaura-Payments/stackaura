"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useTransition } from "react";
import "../dashboard/console.css";
import { cn } from "../components/stackaura-ui";

const navItems = [
  { href: "/admin/overview", label: "Overview" },
  { href: "/admin/business-verification", label: "Business verification" },
  { href: "/dashboard", label: "Merchant dashboard" },
  { href: "/", label: "Website" },
];

function isActivePath(pathname: string, href: string) {
  if (href === "/admin/overview")
    return pathname === "/admin" || pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function LogoutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function logout() {
    startTransition(async () => {
      await fetch("/api/auth/logout", {
        method: "POST",
      });

      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <button
      onClick={logout}
      disabled={isPending}
      className="console-button console-button-secondary"
    >
      {isPending ? "Signing out…" : "Sign out"}
    </button>
  );
}

export default function AdminShell({
  children,
  userEmail,
}: {
  children: ReactNode;
  userEmail: string;
}) {
  const pathname = usePathname();

  return (
    <div className="merchant-console min-h-screen pb-12">
      <header className="console-header">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/admin/overview"
            className="flex items-center gap-3 text-sm font-semibold"
          >
            <Image
              src="/stackaura-logo.png"
              alt=""
              width={32}
              height={32}
              className="rounded"
            />
            Stackaura Admin
          </Link>
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <span className="console-muted break-all text-sm">
              {userEmail}
            </span>
            <LogoutButton />
          </div>
        </div>
        <nav
          aria-label="Admin navigation"
          className="mx-auto flex max-w-7xl flex-wrap gap-1 px-4 pb-2 sm:px-6"
        >
          {navItems.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActivePath(pathname, href) ? "page" : undefined}
              className={cn(
                "console-nav-item inline-flex",
                isActivePath(pathname, href) && "console-nav-item-active",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
