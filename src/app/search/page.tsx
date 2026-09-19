import Link from "next/link";
import { auth } from "@/lib/auth";
import { getOptionalActor } from "@/lib/session";
import { searchPeople } from "@/lib/people-search";
import { ExploreSearchBar } from "@/components/explore/ExploreSearchBar";
import { parseExploreQuery } from "@/lib/explore-query";
import "@/app/landing.css";

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function PublicSearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = parseExploreQuery(params.q);
  const session = await auth();
  const actor = session?.user ? await getOptionalActor() : null;
  const viewerProfileId = actor?.profile.id;

  const result = q
    ? await searchPeople(q, {
        viewerProfileId,
        persistRecommendations: Boolean(viewerProfileId),
      })
    : { ok: true as const, hits: [] };

  return (
    <div className="landing min-h-screen">
      <header className="landing-public-chrome">
        <Link href="/" className="landing-nav-logo">
          Croxane
        </Link>
        <div className="landing-public-chrome-actions">
          {session?.user ? (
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
        <h1 className="landing-search-title">Search people</h1>
        <ExploreSearchBar initialQuery={q} action="/search" />

        {!q ? (
          <p className="landing-section-body" style={{ marginTop: "1rem" }}>
            Ask in natural language — e.g. &ldquo;AI founders in Tirana&rdquo; or
            &ldquo;creators covering generative video open to startups.&rdquo;
          </p>
        ) : null}

        {q && !result.ok ? (
          <p className="landing-section-body" style={{ marginTop: "1rem" }}>
            {result.error}
          </p>
        ) : null}

        {q && result.hits.length === 0 ? (
          <div className="landing-search-empty">
            <p className="landing-hub-alt-title">No matches yet</p>
            <p className="landing-hub-alt-body">
              The network is still small. Create your Croxane and invite people
              who want to be found.
            </p>
            {!session ? (
              <Link href="/signup" className="landing-btn landing-btn-accent">
                Create your Croxane
              </Link>
            ) : null}
          </div>
        ) : null}

        {result.hits.length > 0 && !session ? (
          <p className="landing-search-softgate">
            <Link href="/signup" className="landing-hub-secondary">
              Create a Croxane
            </Link>{" "}
            to stay discoverable and keep searching with your AI.
          </p>
        ) : null}

        <ul className="landing-search-results">
          {result.hits.map((hit) => (
            <li key={hit.profileId} className="landing-search-hit">
              <div className="landing-search-hit-top">
                <div>
                  <Link href={`/${hit.username}`} className="landing-search-hit-name">
                    {hit.displayName}
                  </Link>
                  <p className="landing-search-hit-meta">
                    @{hit.username}
                    {hit.headline ? ` · ${hit.headline}` : ""}
                    {hit.location ? ` · ${hit.location}` : ""}
                  </p>
                </div>
                {hit.identityVerifiedAt ? (
                  <span className="landing-search-hit-verified">
                    Verified {hit.identityVerifiedAt.toLocaleDateString()}
                  </span>
                ) : null}
              </div>
              <p className="landing-search-hit-headline">{hit.headlineMatch}</p>
              <p className="landing-search-hit-reason">
                Relevant because: {hit.reason}
              </p>
              {hit.whyNow ? (
                <p className="landing-search-hit-meta">Why now: {hit.whyNow}</p>
              ) : null}
              {hit.findMeFor ? (
                <p className="landing-search-hit-meta">
                  Find them for: {hit.findMeFor}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
