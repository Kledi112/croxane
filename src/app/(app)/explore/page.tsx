import Link from "next/link";
import { requireActor } from "@/lib/session";
import { ExploreSearchBar } from "@/components/explore/ExploreSearchBar";
import { parseExploreQuery } from "@/lib/explore-query";
import { exploreNetwork } from "@/lib/explore-network";
import { ensureSearchTokens } from "@/lib/search-tokens";

const EXAMPLE_PROMPTS = [
  "Who is working on something similar to my project?",
  "Find people who could help with what I'm building.",
  "What are others building around AI education?",
  "Who shares my current interests?",
  "Where are the less explored angles around my idea?",
];

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function ExplorePage({ searchParams }: Props) {
  const actor = await requireActor();
  const params = await searchParams;
  const q = parseExploreQuery(params.q);
  // Allow longer explore intents than directory-style @handles
  const intent = (params.q ?? "").trim().slice(0, 500) || q;

  const tokenState = await ensureSearchTokens(actor.profile.id);

  const result = intent
    ? await exploreNetwork(intent, { viewerProfileId: actor.profile.id })
    : null;

  const example =
    EXAMPLE_PROMPTS[Math.floor(Date.now() / 86_400_000) % EXAMPLE_PROMPTS.length];

  return (
    <div>
      <div className="px-5 py-10">
        <h1 className="font-serif text-3xl tracking-tight text-croxane-white md:text-4xl">
          What are you looking for?
        </h1>
        <p className="mt-2 max-w-md text-sm text-croxane-muted">
          Discover people, projects, and how they connect across Croxane.
        </p>

        <div className="mt-8">
          <ExploreSearchBar
            initialQuery={intent}
            action="/explore"
            variant="app"
            placeholder="Ask Croxane…"
          />
        </div>

        {!intent ? (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-croxane-muted">Try asking:</p>
            <Link
              href={`/explore?q=${encodeURIComponent(example)}`}
              className="block text-sm text-croxane-white hover:text-croxane-orange"
            >
              “{example}”
            </Link>
            <p className="pt-4 text-xs text-croxane-muted">
              Or{" "}
              <Link
                href="/croxane/ai"
                className="text-croxane-orange hover:underline"
              >
                ask through your AI →
              </Link>
            </p>
            <p className="text-xs text-croxane-muted">
              {tokenState.balance} of {tokenState.dailyGrant} search tokens left
              today
            </p>
          </div>
        ) : null}

        {result && !result.ok ? (
          <p className="mt-6 text-sm text-croxane-coral">{result.error}</p>
        ) : null}

        {result?.ok ? (
          <div className="mt-10 space-y-10">
            {result.people.length > 0 ? (
              <section>
                <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                  People
                </h2>
                <ul className="mt-4 space-y-4">
                  {result.people.map((p) => (
                    <li
                      key={p.username}
                      className="rounded-2xl border border-croxane-border px-4 py-4"
                    >
                      <Link
                        href={`/${p.username}`}
                        className="text-base font-semibold text-croxane-white hover:underline"
                      >
                        {p.displayName}
                      </Link>
                      {p.headline ? (
                        <p className="mt-0.5 text-sm text-croxane-muted">
                          {p.headline}
                        </p>
                      ) : null}
                      <p className="mt-3 text-[11px] font-semibold tracking-[0.12em] text-croxane-muted uppercase">
                        Why relevant
                      </p>
                      <p className="mt-1 text-sm text-croxane-muted">
                        {p.reason}
                      </p>
                      <Link
                        href={`/${p.username}`}
                        className="mt-3 inline-block text-sm text-croxane-coral hover:underline"
                      >
                        View Croxane →
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {result.projects.length > 0 ? (
              <section>
                <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                  Projects
                </h2>
                <ul className="mt-4 space-y-4">
                  {result.projects.map((p) => (
                    <li
                      key={p.projectId}
                      className="rounded-2xl border border-croxane-border px-4 py-4"
                    >
                      <p className="text-base font-semibold text-croxane-white">
                        {p.title}
                      </p>
                      <p className="mt-0.5 text-sm text-croxane-muted">
                        by{" "}
                        <Link
                          href={`/${p.ownerUsername}`}
                          className="hover:underline"
                        >
                          @{p.ownerUsername}
                        </Link>
                      </p>
                      <p className="mt-3 text-[11px] font-semibold tracking-[0.12em] text-croxane-muted uppercase">
                        Why relevant
                      </p>
                      <p className="mt-1 text-sm text-croxane-muted">
                        {p.reason}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {(result.overlaps.length > 0 ||
              result.underrepresented_angles.length > 0) && (
              <section>
                <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                  Network insight
                </h2>
                <p className="mt-2 text-xs text-croxane-muted">
                  Based on Croxane — not the whole market.
                </p>
                <ul className="mt-4 space-y-3">
                  {[...result.overlaps, ...result.underrepresented_angles].map(
                    (line) => (
                      <li
                        key={line}
                        className="rounded-2xl border border-croxane-border px-4 py-3 text-sm text-croxane-white"
                      >
                        {line}
                      </li>
                    ),
                  )}
                </ul>
              </section>
            )}

            {result.people.length === 0 &&
            result.projects.length === 0 &&
            result.overlaps.length === 0 ? (
              <p className="text-sm text-croxane-muted">
                Nothing clear in Croxane for that yet. Try a different angle —
                or ask through your AI.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
