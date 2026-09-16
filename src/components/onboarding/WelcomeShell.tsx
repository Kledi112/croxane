"use client";

import { useEffect, useState } from "react";
import { CroxaneMark } from "@/components/brand/CroxaneMark";
import { FinishLaterButton } from "@/components/onboarding/FinishLaterButton";
import { WelcomeThemeToggle } from "@/components/onboarding/WelcomeThemeToggle";
import { logoutAction } from "@/lib/actions/auth";

const STORAGE_KEY = "croxane-welcome-theme";

type WelcomeTheme = "light" | "dark";

type WelcomeShellProps = {
  children: React.ReactNode;
};

export function WelcomeShell({ children }: WelcomeShellProps) {
  const [theme, setTheme] = useState<WelcomeTheme>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === "dark" || stored === "light") {
        setTheme(stored);
      }
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme, ready]);

  function toggleTheme() {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  }

  return (
    <div className="welcome" data-theme={theme}>
      <div className="welcome-shell">
        <header className="welcome-top">
          <CroxaneMark
            layout="icon"
            variant={theme === "light" ? "light" : "dark"}
            iconSize={28}
            href={null}
          />
          <div className="welcome-top-actions">
            <WelcomeThemeToggle theme={theme} onToggle={toggleTheme} />
            <FinishLaterButton
              label="Finish later"
              className="welcome-link welcome-link-accent"
            />
            <form action={logoutAction}>
              <button type="submit" className="welcome-link">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main className="welcome-main">{children}</main>
      </div>
    </div>
  );
}
