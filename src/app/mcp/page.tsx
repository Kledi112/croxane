import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import "@/app/landing.css";

export const metadata: Metadata = {
  title: "For AI — Croxane",
  description:
    "Use Croxane with your AI. Search people and fetch profiles through Croxane APIs / MCP.",
};

export default async function McpPage() {
  const session = await auth();

  return (
    <div className="landing min-h-screen">
      <header className="landing-public-chrome">
        <Link href="/" className="landing-nav-logo">
          Croxane
        </Link>
        <div className="landing-public-chrome-actions">
          {session ? (
            <Link href="/home" className="landing-btn landing-btn-accent">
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
      </header>

      <main className="landing-search-main">
        <p className="landing-dual-label">For AI</p>
        <h1 className="landing-search-title" style={{ marginTop: "0.5rem" }}>
          Use Croxane with your AI
        </h1>
        <p className="landing-section-body">
          Your AI can search Croxane directly to find people and projects
          relevant to what you&apos;re asking. Technical access is available
          through Croxane APIs / MCP.
        </p>

        <section style={{ marginTop: "2.5rem" }}>
          <h2 className="landing-hub-alt-title">Tools</h2>
          <ul className="landing-section-body" style={{ paddingLeft: "1.1rem" }}>
            <li style={{ marginTop: "0.75rem" }}>
              <code className="landing-code">search_people</code> — natural-language
              people search with why-match
            </li>
            <li style={{ marginTop: "0.75rem" }}>
              <code className="landing-code">get_profile</code> — fetch a public
              Croxane by username or croxane id
            </li>
            <li style={{ marginTop: "0.75rem", opacity: 0.85 }}>
              Write tools (propose project updates) coming later — always with
              your confirmation
            </li>
          </ul>
        </section>

        <section style={{ marginTop: "2.5rem" }}>
          <h2 className="landing-hub-alt-title">Requirement</h2>
          <p className="landing-section-body">
            Create your own Croxane to use MCP search. Public profiles stay
            readable on the web without connecting an AI.
          </p>
          {!session ? (
            <Link
              href="/signup"
              className="landing-btn landing-btn-accent"
              style={{ marginTop: "1rem" }}
            >
              Create your Croxane
            </Link>
          ) : null}
        </section>

        <section
          className="landing-dual-card"
          style={{ marginTop: "2.5rem" }}
        >
          <h2 className="landing-hub-alt-title">Install (coming soon)</h2>
          <p className="landing-section-body">
            Endpoint scaffolding lives at{" "}
            <code className="landing-code">/api/mcp</code>. Client install
            snippets for Claude, Cursor, and ChatGPT will land here when the
            server is authenticated and stable.
          </p>
          <pre
            className="landing-code"
            style={{
              display: "block",
              marginTop: "1rem",
              padding: "1rem",
              overflowX: "auto",
              whiteSpace: "pre",
              fontSize: "0.8rem",
            }}
          >
{`{
  "mcpServers": {
    "croxane": {
      "url": "https://croxane.com/api/mcp"
    }
  }
}`}
          </pre>
        </section>
      </main>
    </div>
  );
}
