import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import "@/app/landing.css";

export const metadata: Metadata = {
  title: "For AI — Croxane",
  description:
    "Understand me. Explore the network. Keep me current — via Croxane MCP.",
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
            <>
              <Link href="/settings?section=mcp" className="landing-link">
                Connect MCP
              </Link>
                <Link href="/croxane" className="landing-btn landing-btn-accent">
                Open app
              </Link>
            </>
          ) : (
            <>
              <Link
                href={
                  "/login?callbackUrl=" +
                  encodeURIComponent("/settings?section=mcp")
                }
                className="landing-link"
              >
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
          Understand me. Explore the network. Keep me current.
        </h1>
        <p className="landing-section-body">
          Croxane MCP at <code className="landing-code">/api/mcp</code> is the
          network your AI can search — and a propose → Accept path so your
          representation stays current. Per-user API keys; writes never touch
          someone else&apos;s Croxane.
        </p>

        <section style={{ marginTop: "2.5rem" }}>
          <h2 className="landing-hub-alt-title">Understand me</h2>
          <ul className="landing-section-body" style={{ paddingLeft: "1.1rem" }}>
            <li style={{ marginTop: "0.5rem" }}>
              <code className="landing-code">get_my_croxane</code>,{" "}
              <code className="landing-code">list_my_projects</code>,{" "}
              <code className="landing-code">get_freshness</code>,{" "}
              <code className="landing-code">list_my_pending_proposals</code>
            </li>
          </ul>
        </section>

        <section style={{ marginTop: "2rem" }}>
          <h2 className="landing-hub-alt-title">Explore the network</h2>
          <ul className="landing-section-body" style={{ paddingLeft: "1.1rem" }}>
            <li style={{ marginTop: "0.5rem" }}>
              <code className="landing-code">search_people</code>,{" "}
              <code className="landing-code">search_projects</code>,{" "}
              <code className="landing-code">explore_network</code>
            </li>
            <li style={{ marginTop: "0.5rem" }}>
              <code className="landing-code">get_profile</code>,{" "}
              <code className="landing-code">get_project</code>,{" "}
              <code className="landing-code">list_projects</code>,{" "}
              <code className="landing-code">explain_match</code>
            </li>
          </ul>
        </section>

        <section style={{ marginTop: "2rem" }}>
          <h2 className="landing-hub-alt-title">Keep me current</h2>
          <ul className="landing-section-body" style={{ paddingLeft: "1.1rem" }}>
            <li style={{ marginTop: "0.5rem" }}>
              <code className="landing-code">propose_profile_update</code>,{" "}
              <code className="landing-code">propose_project_create</code>,{" "}
              <code className="landing-code">propose_project_update</code>,{" "}
              <code className="landing-code">propose_project_archive</code>
            </li>
            <li style={{ marginTop: "0.5rem" }}>
              <code className="landing-code">propose_croxane_update</code>,{" "}
              <code className="landing-code">propose_passport_import</code>
            </li>
            <li style={{ marginTop: "0.5rem" }}>
              Accept / Reject on <code className="landing-code">/croxane</code> —
              nothing writes until you confirm.
            </li>
          </ul>
        </section>

        <section style={{ marginTop: "2.5rem" }}>
          <h2 className="landing-hub-alt-title">Auth</h2>
          <p className="landing-section-body">
            You need a Croxane account first. Then create a personal key in{" "}
            <Link href="/settings?section=mcp" className="landing-link">
              Settings → MCP
            </Link>
            . Pass{" "}
            <code className="landing-code">Authorization: Bearer crx_…</code>.
          </p>
          {!session ? (
            <p className="landing-section-body" style={{ marginTop: "1rem" }}>
              <Link href="/signup" className="landing-btn landing-btn-accent">
                Create your Croxane →
              </Link>
            </p>
          ) : (
            <p className="landing-section-body" style={{ marginTop: "1rem" }}>
              <Link
                href="/settings?section=mcp"
                className="landing-btn landing-btn-accent"
              >
                Create API key →
              </Link>
            </p>
          )}
        </section>

        <section
          className="landing-dual-card"
          style={{ marginTop: "2.5rem" }}
        >
          <h2 className="landing-hub-alt-title">Install (local)</h2>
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
      "url": "http://localhost:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer crx_YOUR_PERSONAL_KEY"
      }
    }
  }
}`}
          </pre>
        </section>
      </main>
    </div>
  );
}
