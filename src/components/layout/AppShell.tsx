"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  Home,
  Search,
  Users,
  MessageCircle,
  Sparkles,
  Bell,
  Settings,
  Heart,
} from "lucide-react";
import { CroxaneMark } from "@/components/brand/CroxaneMark";
import { CroxaneLoadingOverlay } from "@/components/brand/CroxaneLoadingScreen";
import { CreditsChip } from "@/components/layout/CreditsChip";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useSectionLoading } from "@/hooks/useSectionLoading";
import { useTheme } from "@/components/theme/ThemeProvider";
import { E2eeKeyBootstrap } from "@/components/e2ee/E2eeKeyBootstrap";
import { InviteModal } from "@/components/layout/InviteModal";
import { DatingTeaserModal } from "@/components/layout/DatingTeaserModal";

const navItems = [
  { href: "/home", label: "Home", short: "Home", Icon: Home },
  { href: "/explore", label: "Explore", short: "Explore", Icon: Search },
  { href: "/connections", label: "Connections", short: "Connect", Icon: Users },
  { href: "/messages", label: "Messages", short: "Messages", Icon: MessageCircle },
  { href: "/croxane", label: "My Croxane", short: "Croxane", Icon: Sparkles },
] as const;

function isNavActive(pathname: string, href: string) {
  if (href === "/connections") {
    return pathname === "/connections" || pathname.startsWith("/connections/") || pathname.startsWith("/network");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AppShellProps = {
  children: React.ReactNode;
  profileId: string;
  username: string;
  displayName: string;
  tokenBalance?: number;
  unreadCount?: number;
  rightRail?: React.ReactNode;
};

export function AppShell({
  children,
  profileId,
  username,
  displayName,
  tokenBalance,
  unreadCount = 0,
  rightRail,
}: AppShellProps) {
  const pathname = usePathname();
  const { resolved } = useTheme();
  const { loading: sectionLoading, startLoading } = useSectionLoading();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [datingOpen, setDatingOpen] = useState(false);

  const onSectionNav = (href: string) => {
    const next = href.split("?")[0]?.split("#")[0] ?? href;
    if (next !== pathname) startLoading();
  };

  const markVariant = resolved === "dark" ? "dark" : "light";

  const isSettings = pathname.startsWith("/settings");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl gap-0 px-0 md:gap-6 md:px-6">
      <E2eeKeyBootstrap profileId={profileId} />
      {/* Desktop left rail */}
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

        <div className="mt-auto space-y-3">
          <button
            type="button"
            onClick={() => setDatingOpen(true)}
            className="w-full rounded-xl border border-dashed border-croxane-border px-3 py-3 text-left transition-colors hover:border-croxane-muted"
          >
            <span className="flex items-center gap-2 text-sm text-croxane-muted">
              <Heart className="h-4 w-4" strokeWidth={1.5} aria-hidden />
              Croxane Dating
            </span>
            <span className="mt-1 block text-[10px] font-semibold tracking-[0.16em] text-croxane-muted uppercase">
              Coming soon
            </span>
          </button>
        </div>

        <div className="mt-4 space-y-3 border-t border-croxane-border pt-4">
          {typeof tokenBalance === "number" ? (
            <CreditsChip
              balance={tokenBalance}
              onNavigate={() => onSectionNav("/credits")}
              className="w-full justify-center"
            />
          ) : null}

          <Link
            href={`/profile/${username}`}
            prefetch={false}
            onClick={() => onSectionNav(`/profile/${username}`)}
            className="block rounded-xl px-3 py-2 hover:bg-croxane-charcoal"
          >
            <p className="truncate text-sm font-medium text-croxane-white">
              {displayName}
            </p>
            <p className="truncate text-xs text-croxane-muted">@{username}</p>
          </Link>

          <div className="flex items-center gap-1 px-1">
            <Link
              href="/activity"
              prefetch={false}
              onClick={() => onSectionNav("/activity")}
              className={`relative inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-xs transition-colors ${
                pathname.startsWith("/activity")
                  ? "bg-croxane-ink text-croxane-white"
                  : "text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
              }`}
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              Activity
              {unreadCount > 0 ? (
                <span className="absolute top-1.5 right-2 h-1.5 w-1.5 rounded-full bg-croxane-coral" />
              ) : null}
            </Link>
            <Link
              href="/settings"
              prefetch={false}
              onClick={() => onSectionNav("/settings")}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                pathname.startsWith("/settings")
                  ? "bg-croxane-ink text-croxane-white"
                  : "text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
              }`}
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" strokeWidth={1.75} />
            </Link>
            <ThemeToggle compact />
          </div>
        </div>
      </aside>

      {/* Main column — wider on Settings for X-style split pane */}
      <div
        className={`relative flex min-h-screen min-w-0 flex-1 flex-col border-x border-croxane-border ${
          isSettings ? "md:max-w-3xl lg:max-w-4xl" : "md:max-w-xl"
        }`}
      >        {/* Mobile top strip */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-croxane-border bg-croxane-black/90 px-4 py-2.5 backdrop-blur-md md:hidden">
          <CroxaneMark
            layout="icon"
            variant={markVariant}
            href="/home"
            iconSize={26}
            onClick={() => onSectionNav("/home")}
          />
          <div className="flex items-center gap-1.5">
            {typeof tokenBalance === "number" ? (
              <CreditsChip
                balance={tokenBalance}
                size="sm"
                onNavigate={() => onSectionNav("/credits")}
              />
            ) : null}
            <Link
              href="/activity"
              prefetch={false}
              onClick={() => onSectionNav("/activity")}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
              aria-label={
                unreadCount > 0
                  ? `Activity, ${unreadCount} unread`
                  : "Activity"
              }
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} />
              {unreadCount > 0 ? (
                <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-croxane-coral" />
              ) : null}
            </Link>
            <Link
              href="/settings"
              prefetch={false}
              onClick={() => onSectionNav("/settings")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
        </div>

        <main className="flex-1 pb-20 md:pb-0">{children}</main>
      </div>

      {/* Right rail — hidden on Settings */}
      {!isSettings ? (
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 overflow-y-auto py-6 lg:block">
          {rightRail ?? (
            <div className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                Your Croxane
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
                Discoveries appear here.
              </p>
            </div>
          )}
        </aside>
      ) : null}

      {/* Mobile bottom tabs */}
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
                    active
                      ? "text-croxane-coral"
                      : "text-croxane-muted"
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
      <DatingTeaserModal
        open={datingOpen}
        onClose={() => setDatingOpen(false)}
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
