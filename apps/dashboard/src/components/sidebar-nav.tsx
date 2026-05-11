"use client";

import clsx from "clsx";
import { Activity, FlaskConical, Gauge, Github, LayoutDashboard, Stethoscope, TerminalSquare, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    href: "/",
    label: "Doctor",
    icon: Stethoscope
  },
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard
  },
  {
    href: "/dashboard/rpc",
    label: "RPC",
    icon: Gauge
  },
  {
    href: "/dashboard/transactions",
    label: "Transactions",
    icon: Activity
  },
  {
    href: "/dashboard/errors",
    label: "Errors",
    icon: TriangleAlert
  },
  {
    href: "/demo",
    label: "Demo",
    icon: FlaskConical
  }
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white shadow-sidebar backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <Link href="/" className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-solana-green/25 bg-solana-green/10 text-solana-green shadow-glow">
              <Stethoscope size={21} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight sm:text-base">Solana TX Doctor</p>
              <p className="truncate text-xs text-slate-300">Mock-safe reliability console</p>
            </div>
          </Link>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            <span className="rounded-full border border-solana-green/25 bg-solana-green/10 px-2.5 py-1 text-xs font-semibold text-solana-green">
              devnet
            </span>
            <span className="rounded-full border border-solana-orange/25 bg-solana-orange/10 px-2.5 py-1 text-xs font-semibold text-solana-orange">
              USE_MOCK_DATA=true
            </span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-9 items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition hover:border-solana-cyan/40 hover:bg-solana-cyan/10 hover:text-white sm:inline-flex"
            >
              <Github size={15} aria-hidden="true" />
              GitHub
            </a>
            <Link
              href="/"
              className="hidden min-h-9 items-center gap-2 rounded-md border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition hover:border-solana-green/40 hover:bg-solana-green/10 hover:text-white sm:inline-flex"
            >
              <TerminalSquare size={15} aria-hidden="true" />
              CLI
            </Link>
          </div>
        </div>

        <nav className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "group flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition sm:text-sm lg:w-auto",
                  isActive
                    ? "border-solana-green/40 bg-white text-navy shadow-sm"
                    : "border-white/10 bg-white/[0.035] text-slate-300 hover:border-solana-cyan/35 hover:bg-white/[0.08] hover:text-white"
                )}
              >
                <Icon
                  size={17}
                  aria-hidden="true"
                  className={clsx(isActive ? "text-[#0f766e]" : "text-slate-400 group-hover:text-solana-green")}
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
