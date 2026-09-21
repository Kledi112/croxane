"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  HeartCrack,
  KeyRound,
  LogOut,
  Palette,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { DeleteAccountButton } from "@/components/profile/DeleteAccountButton";
import { McpApiKeysSettings } from "@/components/settings/McpApiKeysSettings";
import { logoutAction } from "@/lib/actions/auth";
import type { SettingsSectionId } from "@/components/settings/sections";

type McpKeyRow = {
  id: string;
  name: string;
  tokenPrefix: string;
  scopes: string[] | null;
  lastUsedAt: Date | string | null;
  revokedAt: Date | string | null;
  createdAt: Date | string;
};

type SettingsShellProps = {
  section: SettingsSectionId;
  username: string;
  displayName: string;
  deferred: boolean;
  /** On mobile, show only the category list (no detail). */
  listOnly: boolean;
  mcpKeys: McpKeyRow[];
  searchTokenBalance?: number;
  searchTokenDailyGrant?: number;
};

const NAV: {
  id: SettingsSectionId;
  label: string;
}[] = [
  { id: "account", label: "Your account" },
  { id: "appearance", label: "Appearance" },
  { id: "croxane", label: "Your Croxane" },
  { id: "mcp", label: "AI connection" },
];

function SettingsRow({
  href,
  icon: Icon,
  title,
  description,
}: {
  href?: string;
  icon: typeof UserRound;
  title: string;
  description: string;
}) {
  const inner = (
    <>
      <Icon
        className="mt-0.5 h-5 w-5 shrink-0 text-croxane-muted"
        strokeWidth={1.75}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium text-croxane-white">{title}</p>
        <p className="mt-0.5 text-sm leading-snug text-croxane-muted">
          {description}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-croxane-muted" strokeWidth={1.75} />
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="flex items-start gap-4 px-4 py-4 transition-colors hover:bg-croxane-charcoal/50"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="flex items-start gap-4 px-4 py-4">{inner}</div>
  );
}

function SectionDetail({
  section,
  username,
  displayName,
  deferred,
  mcpKeys,
  searchTokenBalance,
  searchTokenDailyGrant,
}: Omit<SettingsShellProps, "listOnly">) {
  if (section === "appearance") {
    return (
      <div>
        <div className="border-b border-croxane-border px-4 py-4">
          <h2 className="font-display text-xl font-bold text-croxane-white">
            Appearance
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
            Manage how Croxane looks for you. Light, dark, or match your system.
          </p>
        </div>
        <div className="px-4 py-5">
          <div className="mb-3 flex items-center gap-3">
            <Palette className="h-5 w-5 text-croxane-muted" strokeWidth={1.75} />
            <div>
              <p className="text-[15px] font-medium text-croxane-white">
                Display
              </p>
              <p className="text-sm text-croxane-muted">
                Choose your preferred theme.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </div>
    );
  }

  if (section === "mcp") {
    return (
      <div>
        <div className="border-b border-croxane-border px-4 py-4">
          <h2 className="font-display text-xl font-bold text-croxane-white">
            AI connection
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
            Connect Croxane to your AI. Prefer the guided flow on{" "}
            <Link href="/croxane/ai" className="text-croxane-orange hover:underline">
              My Croxane → Connect your AI
            </Link>
            .
          </p>
        </div>
        <McpApiKeysSettings keys={mcpKeys} />
      </div>
    );
  }

  if (section === "croxane") {
    return (
      <div>
        <div className="border-b border-croxane-border px-4 py-4">
          <h2 className="font-display text-xl font-bold text-croxane-white">
            Your Croxane
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
            Manage your AI representative — put it to work, ask it questions, or
            finish awakening.
          </p>
        </div>
        <div className="divide-y divide-croxane-border">
          <SettingsRow
            href="/croxane"
            icon={Sparkles}
            title="My Croxane"
            description="Open your Croxane hub, portrait, and persona."
          />
          {deferred ? (
            <SettingsRow
              href="/welcome"
              icon={Sparkles}
              title="Finish awakening"
              description="Your Croxane isn’t fully awake yet. Continue onboarding."
            />
          ) : null}
        </div>
      </div>
    );
  }

  // account (default)
  return (
    <div>
      <div className="border-b border-croxane-border px-4 py-4">
        <h2 className="font-display text-xl font-bold text-croxane-white">
          Your account
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
          See information about your account, edit your profile, or manage
          deactivation options.
        </p>
      </div>
      <div className="divide-y divide-croxane-border">
        <SettingsRow
          href="/search"
          icon={Search}
          title="Search tokens"
          description={
            searchTokenBalance !== undefined && searchTokenDailyGrant !== undefined
              ? `${searchTokenBalance} of ${searchTokenDailyGrant} AI searches left today (web + MCP). Refreshes daily.`
              : "AI people search uses a daily token allowance shared with MCP."
          }
        />
        <SettingsRow
          href={`/${username}`}
          icon={UserRound}
          title="Public profile"
          description={`Signed in as ${displayName} (@${username}). See what AI and people see.`}
        />
        <SettingsRow
          href="/croxane"
          icon={KeyRound}
          title="Edit identity"
          description="Update your passport, projects, and privacy on My Croxane."
        />
        <div className="px-4 py-4">
          <div className="flex items-start gap-4">
            <HeartCrack
              className="mt-0.5 h-5 w-5 shrink-0 text-croxane-muted"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-croxane-white">
                Delete your account
              </p>
              <p className="mt-0.5 text-sm leading-snug text-croxane-muted">
                Permanently remove your profile, Croxane, posts, and related
                data. This cannot be undone.
              </p>
              <div className="mt-3">
                <DeleteAccountButton />
              </div>
            </div>
          </div>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-start gap-4 px-4 py-4 text-left transition-colors hover:bg-croxane-charcoal/50"
          >
            <LogOut
              className="mt-0.5 h-5 w-5 shrink-0 text-croxane-muted"
              strokeWidth={1.75}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium text-croxane-white">
                Sign out
              </p>
              <p className="mt-0.5 text-sm leading-snug text-croxane-muted">
                Sign out of Croxane on this device.
              </p>
            </div>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-croxane-muted"
              strokeWidth={1.75}
            />
          </button>
        </form>
      </div>
    </div>
  );
}

export function SettingsShell({
  section,
  username,
  displayName,
  deferred,
  listOnly,
  mcpKeys,
  searchTokenBalance,
  searchTokenDailyGrant,
}: SettingsShellProps) {
  const [query, setQuery] = useState("");

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV;
    return NAV.filter((item) => item.label.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="flex min-h-[70vh] flex-col md:flex-row">
      {/* Category list */}
      <aside
        className={`border-croxane-border md:w-[42%] md:shrink-0 md:border-r ${
          listOnly ? "block" : "hidden md:block"
        }`}
      >
        <div className="sticky top-0 z-10 border-b border-croxane-border bg-croxane-black/90 px-4 py-3 backdrop-blur-md">
          <h1 className="font-display text-xl font-bold text-croxane-white">
            Settings
          </h1>
          <label className="relative mt-3 block">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-croxane-muted"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search settings"
              className="w-full rounded-full border border-croxane-border bg-croxane-charcoal/60 py-2.5 pr-4 pl-10 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-coral"
            />
          </label>
        </div>

        <nav aria-label="Settings categories">
          <ul>
            {filteredNav.map((item) => {
              const showActive = item.id === section;
              return (
                <li key={item.id}>
                  <Link
                    href={`/settings?section=${item.id}`}
                    className={`relative flex items-center justify-between gap-3 px-4 py-4 text-[15px] transition-colors hover:bg-croxane-charcoal/50 ${
                      showActive
                        ? "bg-croxane-charcoal/40 font-semibold text-croxane-white"
                        : "text-croxane-white"
                    }`}
                  >
                    {item.label}
                    <ChevronRight
                      className="h-5 w-5 text-croxane-muted"
                      strokeWidth={1.75}
                    />
                    {showActive ? (
                      <span
                        className={`absolute top-2 right-0 bottom-2 w-1 rounded-l-full bg-croxane-coral ${
                          listOnly ? "hidden md:block" : ""
                        }`}
                        aria-hidden
                      />
                    ) : null}
                  </Link>
                </li>
              );
            })}
            {filteredNav.length === 0 ? (
              <li className="px-4 py-6 text-sm text-croxane-muted">
                No matching settings.
              </li>
            ) : null}
          </ul>
        </nav>
      </aside>

      {/* Detail pane */}
      <section
        className={`min-w-0 flex-1 ${listOnly ? "hidden md:block" : "block"}`}
      >
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-croxane-border bg-croxane-black/90 px-2 py-2 backdrop-blur-md md:hidden">
          <Link
            href="/settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-croxane-white hover:bg-croxane-charcoal"
            aria-label="Back to settings"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
          </Link>
          <p className="font-semibold text-croxane-white">
            {NAV.find((n) => n.id === section)?.label ?? "Settings"}
          </p>
        </div>
        <SectionDetail
          section={section}
          username={username}
          displayName={displayName}
          deferred={deferred}
          mcpKeys={mcpKeys}
          searchTokenBalance={searchTokenBalance}
          searchTokenDailyGrant={searchTokenDailyGrant}
        />
      </section>
    </div>
  );
}
