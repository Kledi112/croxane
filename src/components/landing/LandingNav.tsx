"use client";

import Link from "next/link";

const NAV_LINKS = [
  { href: "#about", label: "About" },
  { href: "#why", label: "Why Croxane" },
  { href: "#explore", label: "Explore" },
  { href: "#how-it-works", label: "How it works" },
] as const;

function closeMenu() {
  const toggle = document.getElementById("landing-nav-toggle");
  if (toggle instanceof HTMLInputElement) toggle.checked = false;
}

type LandingNavProps = {
  signedIn: boolean;
};

export function LandingNav({ signedIn }: LandingNavProps) {
  return (
    <header className="landing-nav">
      <input
        id="landing-nav-toggle"
        className="landing-nav-toggle"
        type="checkbox"
      />

      <div className="landing-nav-bar">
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
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="landing-nav-actions">
          {signedIn ? (
            <Link href="/home" className="landing-btn landing-btn-primary">
              Open app
            </Link>
          ) : (
            <>
              <Link href="/login" className="landing-link">
                Sign in
              </Link>
              <Link href="/signup" className="landing-btn landing-btn-primary">
                Get started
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
        {NAV_LINKS.map((link) => (
          <a key={link.href} href={link.href} onClick={closeMenu}>
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
