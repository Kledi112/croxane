"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { COMMUNITY_PAGES, COMMUNITY_SLUGS } from "@/lib/community";

const NAV_LINKS = [
  { href: "/search", label: "Explore" },
  { href: "#how", label: "How it works" },
  { href: "/mcp", label: "MCP" },
  { href: "/pricing", label: "Pricing" },
] as const;

function closeMenu() {
  const toggle = document.getElementById("landing-nav-toggle");
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

type LandingNavProps = {
  signedIn: boolean;
};

export function LandingNav({ signedIn }: LandingNavProps) {
  const [communityOpen, setCommunityOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!communityOpen) return;

    function onPointerDown(e: PointerEvent) {
      if (!dropdownRef.current?.contains(e.target as Node)) {
        setCommunityOpen(false);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setCommunityOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [communityOpen]);

  return (
    <header className="landing-nav">
      <input
        id="landing-nav-toggle"
        className="landing-nav-toggle"
        type="checkbox"
      />

      <div className="landing-nav-bar">
        <Link href="/" className="landing-nav-logo" aria-label="Croxane home">
          Croxane
        </Link>

        <label
          htmlFor="landing-nav-toggle"
          className="landing-nav-burger"
          aria-label="Open menu"
        >
          <span />
          <span />
          <span />
        </label>

        <nav className="landing-nav-links" aria-label="Page">
          {NAV_LINKS.map((link) =>
            link.href.startsWith("#") ? (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ) : (
              <Link key={link.href} href={link.href}>
                {link.label}
              </Link>
            ),
          )}

          <div className="landing-nav-dropdown" ref={dropdownRef}>
            <button
              type="button"
              className={`landing-nav-dropdown-trigger${communityOpen ? " is-open" : ""}`}
              aria-expanded={communityOpen}
              aria-controls={menuId}
              onClick={() => setCommunityOpen((open) => !open)}
            >
              Community
              <span className="landing-nav-dropdown-caret" aria-hidden />
            </button>
            {communityOpen ? (
              <div id={menuId} className="landing-nav-dropdown-menu" role="menu">
                {COMMUNITY_SLUGS.map((slug) => (
                  <Link
                    key={slug}
                    href={`/community/${slug}`}
                    role="menuitem"
                    onClick={() => setCommunityOpen(false)}
                  >
                    {COMMUNITY_PAGES[slug].label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </nav>

        <div className="landing-nav-actions">
          {signedIn ? (
            <Link href="/croxane" className="landing-btn landing-btn-accent">
              Open app
            </Link>
          ) : (
            <>
              <Link href="/login" className="landing-link">
                Log in
              </Link>
              <Link href="/signup" className="landing-btn landing-btn-accent">
                Create your Croxane
              </Link>
            </>
          )}
        </div>
      </div>

      <label
        htmlFor="landing-nav-toggle"
        className="landing-nav-backdrop"
        aria-label="Close menu"
      />

      <nav className="landing-nav-panel" aria-label="Page sections">
        {NAV_LINKS.map((link) =>
          link.href.startsWith("#") ? (
            <a key={link.href} href={link.href} onClick={closeMenu}>
              {link.label}
            </a>
          ) : (
            <Link key={link.href} href={link.href} onClick={closeMenu}>
              {link.label}
            </Link>
          ),
        )}
        <p className="landing-nav-panel-label">Community</p>
        {COMMUNITY_SLUGS.map((slug) => (
          <Link
            key={slug}
            href={`/community/${slug}`}
            onClick={closeMenu}
          >
            {COMMUNITY_PAGES[slug].label}
          </Link>
        ))}
        <div className="landing-nav-panel-actions">
          {signedIn ? (
            <Link
              href="/croxane"
              className="landing-btn landing-btn-accent"
              onClick={closeMenu}
            >
              Open app
            </Link>
          ) : (
            <>
              <Link href="/login" className="landing-link" onClick={closeMenu}>
                Log in
              </Link>
              <Link
                href="/signup"
                className="landing-btn landing-btn-accent"
                onClick={closeMenu}
              >
                Create your Croxane
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
