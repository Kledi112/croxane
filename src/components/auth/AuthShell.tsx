import type { ReactNode } from "react";

type AuthShellProps = {
  title: string;
  subcopy: string;
  asideLines: string[];
  children: ReactNode;
};

export function AuthShell({
  title,
  subcopy,
  asideLines,
  children,
}: AuthShellProps) {
  return (
    <div className="landing ls-auth">
      <div className="ls-auth-split">
        <aside className="ls-auth-aside" aria-hidden>
          <p className="ls-auth-aside-brand">Croxane</p>
          <p className="ls-auth-aside-lines">
            {asideLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        </aside>

        <main className="ls-auth-main">
          <div className="ls-auth-panel">
            <p className="ls-auth-mobile-lines" aria-hidden>
              {asideLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
            <h1 className="ls-auth-title">{title}</h1>
            <p className="ls-auth-sub">{subcopy}</p>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
