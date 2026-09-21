"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { logoutAction } from "@/lib/actions/auth";

type AvatarMenuProps = {
  username: string;
  displayName: string;
  portraitImageUrl?: string | null;
  compact?: boolean;
  onNavigate?: (href: string) => void;
  onInvite?: () => void;
};

export function AvatarMenu({
  username,
  displayName,
  portraitImageUrl = null,
  compact = false,
  onNavigate,
  onInvite,
}: AvatarMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const initial = (
    parts.length >= 2
      ? `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`
      : displayName.trim()[0] || username[0] || "?"
  ).toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const linkClass =
    "block w-full rounded-lg px-3 py-2 text-left text-sm text-croxane-white hover:bg-croxane-charcoal";

  return (
    <div ref={rootRef} className={`relative ${compact ? "" : "px-1"}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-xl transition-colors hover:bg-croxane-charcoal ${
          compact ? "h-9 w-9 justify-center" : "w-full px-2 py-2"
        }`}
      >
        {portraitImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portraitImageUrl}
            alt=""
            className="h-8 w-8 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] font-semibold tracking-wide text-background">
            {initial}
          </span>
        )}
        {!compact ? (
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-sm font-medium text-croxane-white">
              {displayName}
            </span>
            <span className="block truncate text-xs text-croxane-muted">
              @{username}
            </span>
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="menu"
          className={`absolute z-40 min-w-[12rem] rounded-2xl border border-croxane-border bg-croxane-card p-1.5 shadow-lg ${
            compact ? "top-11 right-0" : "bottom-full left-0 mb-2 w-full"
          }`}
        >
          <Link
            href={`/${username}`}
            prefetch={false}
            role="menuitem"
            className={linkClass}
            onClick={() => {
              onNavigate?.(`/${username}`);
              setOpen(false);
            }}
          >
            Public profile
          </Link>
          <Link
            href="/settings"
            prefetch={false}
            role="menuitem"
            className={linkClass}
            onClick={() => {
              onNavigate?.("/settings");
              setOpen(false);
            }}
          >
            Settings
          </Link>
          <Link
            href="/croxane/ai"
            prefetch={false}
            role="menuitem"
            className={linkClass}
            onClick={() => {
              onNavigate?.("/croxane/ai");
              setOpen(false);
            }}
          >
            API & Keys
          </Link>
          <button
            type="button"
            role="menuitem"
            className={linkClass}
            onClick={() => {
              setOpen(false);
              onInvite?.();
            }}
          >
            Invite
          </button>
          <div className="my-1 flex items-center gap-1 border-t border-croxane-border pt-1">
            <form action={logoutAction} className="min-w-0 flex-1">
              <button type="submit" role="menuitem" className={linkClass}>
                Log out
              </button>
            </form>
            <ThemeToggle compact />
          </div>
        </div>
      ) : null}
    </div>
  );
}
