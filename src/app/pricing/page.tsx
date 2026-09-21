import Link from "next/link";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import "@/app/landing.css";

export const metadata: Metadata = {
  title: "Pricing — Croxane",
  description: "Croxane pricing. Plans coming soon.",
};

export default async function PricingPage() {
  const session = await auth();

  return (
    <div className="landing min-h-screen">
      <header className="landing-public-chrome">
        <Link href="/" className="landing-nav-logo">
          Croxane
        </Link>
        <div className="landing-public-chrome-actions">
          {session ? (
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
      </header>

      <main className="landing-search-main">
        <p className="landing-dual-label">Pricing</p>
        <h1 className="landing-search-title" style={{ marginTop: "0.5rem" }}>
          Plans coming soon
        </h1>
        <p className="landing-section-body">
          We&apos;re still shaping how Croxane will be priced. Create a profile
          today — pricing details will land here when they&apos;re ready.
        </p>
        <Link
          href={session ? "/welcome" : "/signup"}
          className="landing-btn landing-btn-accent"
          style={{ marginTop: "1.5rem" }}
        >
          Create your Croxane
        </Link>
      </main>
    </div>
  );
}
