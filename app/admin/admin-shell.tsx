"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useTransition } from "react";
import "../dashboard/console.css";
import {
  SoftProductBackground,
  cn,
  lightProductCompactGhostButtonClass,
  lightProductHeroClass,
  lightProductMutedTextClass,
  lightProductNavItemClass,
  lightProductSectionEyebrowClass,
  lightProductStatusPillClass,
} from "../components/stackaura-ui";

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

function LogoutButton({ className }: { className?: string }) {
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
      className={
        className ??
        cn(
          lightProductCompactGhostButtonClass,
          "min-h-[44px] w-full rounded-2xl px-4 py-2 sm:w-auto",
        )
      }
    >
      {isPending ? "Signing out…" : className ? "Sign out" : "Logout"}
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

  if (isActivePath(pathname, "/admin/business-verification")) {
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
              <LogoutButton className="console-button console-button-secondary" />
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
                aria-current={pathname === href ? "page" : undefined}
                className={cn(
                  "console-nav-item inline-flex",
                  pathname === href && "console-nav-item-active",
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

  return (
    <SoftProductBackground>
      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-6">
        <header
          className={cn(
            lightProductHeroClass,
            "relative overflow-hidden p-4 sm:p-5 lg:p-6",
          )}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(255,255,255,0.34),transparent_24%),radial-gradient(circle_at_84%_18%,rgba(122,115,255,0.14),transparent_26%),linear-gradient(180deg,rgba(255,255,255,0.14),transparent_24%)]" />

          <div className="relative flex flex-col gap-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-4">
                  <div className="flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-[24px] border border-white/48 bg-[linear-gradient(180deg,rgba(255,255,255,0.34)_0%,rgba(238,246,250,0.24)_100%),radial-gradient(circle_at_30%_25%,rgba(125,211,252,0.18),transparent_52%)] shadow-[0_14px_32px_rgba(122,146,168,0.14),inset_0_1px_0_rgba(255,255,255,0.58)] backdrop-blur-2xl">
                    <Image
                      src="/stackaura-logo.png"
                      alt="Stackaura"
                      width={40}
                      height={40}
                      className="object-contain"
                      priority
                    />
                  </div>

                  <div className="min-w-0">
                    <div className={lightProductSectionEyebrowClass}>
                      Internal owner tooling
                    </div>
                    <div className="mt-1 text-xl font-semibold tracking-tight text-[#0a2540] sm:text-2xl">
                      Stackaura Admin Analytics
                    </div>
                    <div
                      className={cn(
                        lightProductMutedTextClass,
                        "mt-2 max-w-2xl",
                      )}
                    >
                      Internal visibility into merchant growth, payment
                      performance, webhook health, and support operations across
                      the platform.
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={lightProductStatusPillClass("warning")}>
                  Admin only
                </span>
                <span className={lightProductStatusPillClass("violet")}>
                  {userEmail}
                </span>
                <LogoutButton />
              </div>
            </div>

            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <nav className="grid w-full grid-cols-1 gap-2 rounded-[24px] border border-white/44 bg-white/20 p-1.5 shadow-[0_8px_20px_rgba(133,156,180,0.08)] backdrop-blur-2xl sm:flex sm:flex-wrap xl:w-auto">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={lightProductNavItemClass(
                      isActivePath(pathname, item.href),
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>

              <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#6b7c93]">
                <span className={lightProductStatusPillClass("success")}>
                  Internal operations
                </span>
                <span className="hidden sm:inline">
                  No public navigation exposure
                </span>
              </div>
            </div>
          </div>
        </header>
      </div>

      <div className="relative z-10 pb-10">{children}</div>
    </SoftProductBackground>
  );
}
