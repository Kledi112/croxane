"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { Home, Search, Sparkles, Settings } from "lucide-react";
import { CroxaneMark } from "@/components/brand/CroxaneMark";
import { CroxaneLoadingOverlay } from "@/components/brand/CroxaneLoadingScreen";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useSectionLoading } from "@/hooks/useSectionLoading";
import { useTheme } from "@/components/theme/ThemeProvider";
import { InviteModal } from "@/components/layout/InviteModal";
import { AwakenBanner } from "@/components/layout/AwakenBanner";

const navItems = [
  { href: "/home", label: "Home", short: "Home", Icon: Home },
  { href: "/search", label: "Search", short: "Search", Icon: Search },
  { href: "/croxane", label: "My Croxane", short: "Croxane", Icon: Sparkles },
  { href: "/settings", label: "Settings", short: "Settings", Icon: Settings },
] as const;

function isNavActive(pathname: string, href: string) {
  if (href === "/search") {
    return (
      pathname === "/search" ||
      pathname.startsWith("/search/") ||
      pathname === "/explore" ||
      pathname.startsWith("/explore/")
    );
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AppShellProps = {
  children: React.ReactNode;
  profileId: string;
  username: string;
  displayName: string;
  croxaneActive?: boolean;
  rightRail?: React.ReactNode;
};

export function AppShell({
  children,
  username,
  displayName,
  croxaneActive = true,
  rightRail,
}: AppShellProps) {
  const pathname = usePathname();
  const { resolved } = useTheme();
  const { loading: sectionLoading, startLoading } = useSectionLoading();
  const [inviteOpen, setInviteOpen] = useState(false);

  const onSectionNav = (href: string) => {
    const next = href.split("?")[0]?.split("#")[0] ?? href;
    if (next !== pathname) startLoading();
  };

  const markVariant = resolved === "dark" ? "dark" : "light";
  const isSettings = pathname.startsWith("/settings");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl gap-0 px-0 md:gap-6 md:px-6">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col py-6 md:flex">
        <div className="mb-6 px-1">
          <Link
            href="/home"
            prefetch={false}
            onClick={() => onSectionNav("/home")}
            aria-label="Croxane home"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full transition-colors hover:bg-croxane-charcoal"
          >
            <CroxaneMark
              layout="icon"
              variant={markVariant}
              href={null}
              iconSize={28}
            />
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1" aria-label="Primary">
          {navItems.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.Icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={() => onSectionNav(item.href)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-croxane-ink font-semibold text-croxane-white"
                    : "text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
                }`}
              >
                <Icon
                  className="h-[1.15rem] w-[1.15rem] shrink-0"
                  strokeWidth={active ? 2 : 1.75}
                  aria-hidden
                />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-croxane-muted transition-colors hover:bg-croxane-charcoal hover:text-croxane-white"
          >
            Invite
          </button>
        </nav>

        <div className="mt-auto space-y-3 border-t border-croxane-border pt-4">
          <Link
            href={`/${username}`}
            prefetch={false}
            onClick={() => onSectionNav(`/${username}`)}
            className="block rounded-xl px-3 py-2 hover:bg-croxane-charcoal"
          >
            <p className="truncate text-sm font-medium text-croxane-white">
              {displayName}
            </p>
            <p className="truncate text-xs text-croxane-muted">@{username}</p>
          </Link>

          <div className="flex items-center gap-1 px-1">
            <ThemeToggle compact />
          </div>
        </div>
      </aside>

      <div
        className={`relative flex min-h-screen min-w-0 flex-1 flex-col border-x border-croxane-border ${
          isSettings ? "md:max-w-3xl lg:max-w-4xl" : "md:max-w-xl"
        }`}
      >
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-croxane-border bg-croxane-black/90 px-4 py-2.5 backdrop-blur-md md:hidden">
          <CroxaneMark
            layout="icon"
            variant={markVariant}
            href="/home"
            iconSize={26}
            onClick={() => onSectionNav("/home")}
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="inline-flex h-9 items-center rounded-lg px-2 text-xs text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
            >
              Invite
            </button>
          </div>
        </div>

        {!croxaneActive ? <AwakenBanner /> : null}
        <main className="flex-1 pb-20 md:pb-0">{children}</main>
      </div>

      {!isSettings ? (
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 overflow-y-auto py-6 lg:block">
          {rightRail ?? (
            <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                Be discovered
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
                Keep your Croxane current so AI can find you for the right things.
              </p>
            </div>
          )}
        </aside>
      ) : null}

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-croxane-border bg-croxane-black/95 backdrop-blur-md md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Primary"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 pt-1 pb-1">
          {navItems.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.Icon;
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  prefetch={false}
                  onClick={() => onSectionNav(item.href)}
                  className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] ${
                    active ? "text-croxane-coral" : "text-croxane-muted"
                  }`}
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={active ? 2 : 1.75}
                    aria-hidden
                  />
                  <span className={active ? "font-semibold" : ""}>
                    {item.short}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        username={username}
      />

      <AnimatePresence>
        {sectionLoading ? (
          <CroxaneLoadingOverlay
            key="section-loader"
            variant="fullscreen"
            label="Loading section"
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
