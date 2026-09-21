"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  Compass,
  FolderKanban,
  Home,
  Network,
  Search,
  Settings,
  Sparkles,
  Wrench,
} from "lucide-react";
import { CroxaneMark } from "@/components/brand/CroxaneMark";
import { CroxaneLoadingOverlay } from "@/components/brand/CroxaneLoadingScreen";
import { useSectionLoading } from "@/hooks/useSectionLoading";
import { useTheme } from "@/components/theme/ThemeProvider";
import { InviteModal } from "@/components/layout/InviteModal";
import { AwakenBanner } from "@/components/layout/AwakenBanner";
import { AvatarMenu } from "@/components/layout/AvatarMenu";
import { SidebarPromo } from "@/components/layout/SidebarPromo";

const navItems = [
  { href: "/home", label: "Home", short: "Home", Icon: Home, mobile: true },
  {
    href: "/explore",
    label: "Discover",
    short: "Discover",
    Icon: Compass,
    mobile: true,
  },
  {
    href: "/croxane",
    label: "My Croxane",
    short: "My Croxane",
    Icon: Sparkles,
    mobile: true,
  },
  {
    href: "/croxane/projects",
    label: "Projects",
    short: "Projects",
    Icon: FolderKanban,
    mobile: false,
  },
  {
    href: "/network",
    label: "People",
    short: "People",
    Icon: Network,
    mobile: true,
  },
  {
    href: "/croxane/ai",
    label: "API & Tools",
    short: "API",
    Icon: Wrench,
    mobile: false,
  },
  {
    href: "/settings",
    label: "Settings",
    short: "Settings",
    Icon: Settings,
    mobile: false,
  },
] as const;

const mobileNavItems = navItems.filter((item) => item.mobile);

function isNavActive(pathname: string, href: string) {
  if (href === "/home") {
    return pathname === "/home";
  }
  if (href === "/croxane") {
    return pathname === "/croxane";
  }
  if (href === "/croxane/projects") {
    return (
      pathname === "/croxane/projects" ||
      pathname.startsWith("/croxane/projects/")
    );
  }
  if (href === "/croxane/ai") {
    return pathname === "/croxane/ai" || pathname.startsWith("/croxane/ai/");
  }
  if (href === "/explore") {
    return (
      pathname === "/explore" ||
      pathname.startsWith("/explore/") ||
      pathname === "/search" ||
      pathname.startsWith("/search/")
    );
  }
  if (href === "/network") {
    return pathname === "/network" || pathname.startsWith("/network/");
  }
  if (href === "/settings") {
    return pathname === "/settings" || pathname.startsWith("/settings/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

type AppShellProps = {
  children: React.ReactNode;
  profileId: string;
  username: string;
  displayName: string;
  croxaneActive?: boolean;
  portraitImageUrl?: string | null;
};

export function AppShell({
  children,
  username,
  displayName,
  croxaneActive = true,
  portraitImageUrl = null,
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

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <aside className="hidden h-full w-[13.75rem] shrink-0 flex-col border-r border-croxane-border px-4 py-6 lg:flex xl:w-60 xl:px-5">
        <div className="mb-7 px-1">
          <Link
            href="/home"
            prefetch={false}
            onClick={() => onSectionNav("/home")}
            aria-label="Croxane Home"
            className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-80"
          >
            <span className="font-display text-xl font-bold tracking-tight text-croxane-white">
              Croxane
            </span>
            <span
              className="mt-0.5 h-1.5 w-1.5 rounded-full bg-croxane-orange"
              aria-hidden
            />
          </Link>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto" aria-label="Primary">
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

        <div className="mt-auto shrink-0 pt-4">
          <SidebarPromo onNavigate={onSectionNav} />
        </div>
      </aside>

      <div className="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-croxane-border bg-croxane-black/90 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <CroxaneMark
            layout="icon"
            variant={markVariant}
            href="/home"
            iconSize={26}
            onClick={() => onSectionNav("/home")}
          />
          <div className="flex items-center gap-1">
            <Link
              href="/search"
              prefetch={false}
              onClick={() => onSectionNav("/search")}
              aria-label="Search"
              className="flex h-9 w-9 items-center justify-center rounded-full text-croxane-muted transition-colors hover:bg-croxane-charcoal hover:text-croxane-white"
            >
              <Search className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} />
            </Link>
            <AvatarMenu
              username={username}
              displayName={displayName}
              portraitImageUrl={portraitImageUrl}
              compact
              onNavigate={onSectionNav}
              onInvite={() => setInviteOpen(true)}
            />
          </div>
        </div>

        <div className="hidden shrink-0 items-center justify-end gap-2 border-b border-croxane-border/60 bg-croxane-black/80 px-6 py-3 backdrop-blur-md lg:flex">
          <Link
            href="/search"
            prefetch={false}
            onClick={() => onSectionNav("/search")}
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-full text-croxane-muted transition-colors hover:bg-croxane-charcoal hover:text-croxane-white"
          >
            <Search className="h-[1.15rem] w-[1.15rem]" strokeWidth={1.75} />
          </Link>
          <AvatarMenu
            username={username}
            displayName={displayName}
            portraitImageUrl={portraitImageUrl}
            compact
            onNavigate={onSectionNav}
            onInvite={() => setInviteOpen(true)}
          />
        </div>

        {!croxaneActive ? (
          <div className="shrink-0">
            <AwakenBanner />
          </div>
        ) : null}

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[4.5rem] lg:pb-0">
          {children}
        </main>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-croxane-border bg-croxane-black/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Primary"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-between px-1 pt-1 pb-1">
          {mobileNavItems.map((item) => {
            const active = isNavActive(pathname, item.href);
            const Icon = item.Icon;
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  prefetch={false}
                  onClick={() => onSectionNav(item.href)}
                  className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[10px] ${
                    active ? "text-croxane-orange" : "text-croxane-muted"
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
