import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import {
  COMMUNITY_PAGES,
  COMMUNITY_SLUGS,
  isCommunitySlug,
  type CommunitySlug,
} from "@/lib/community";
import "@/app/landing.css";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return COMMUNITY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isCommunitySlug(slug)) return { title: "Community — Croxane" };
  const page = COMMUNITY_PAGES[slug];
  return {
    title: `${page.label} — Croxane`,
    description: page.body,
  };
}

export default async function CommunityPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isCommunitySlug(slug)) notFound();

  const page = COMMUNITY_PAGES[slug as CommunitySlug];
  const session = await auth();
  const createHref = session ? "/welcome" : "/signup";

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
        <p className="landing-dual-label">Community</p>
        <h1 className="landing-search-title" style={{ marginTop: "0.5rem" }}>
          {page.title}
        </h1>
        <p className="landing-section-body">{page.body}</p>

        <ul className="landing-audience-prompts" style={{ marginTop: "2rem" }}>
          {page.prompts.map((prompt) => (
            <li key={prompt}>
              <Link
                href={`/search?q=${encodeURIComponent(prompt)}`}
                className="landing-alt-query"
              >
                “{prompt}”
              </Link>
            </li>
          ))}
        </ul>

        <div className="landing-cta-row" style={{ marginTop: "2rem" }}>
          <Link href={createHref} className="landing-btn landing-btn-accent">
            Create your Croxane
          </Link>
          <Link href="/search" className="landing-btn landing-btn-ghost">
            Explore people
          </Link>
        </div>

        <nav className="landing-community-nav" aria-label="Community">
          {COMMUNITY_SLUGS.map((item) => (
            <Link
              key={item}
              href={`/community/${item}`}
              className={item === slug ? "is-active" : undefined}
            >
              {COMMUNITY_PAGES[item].label}
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
