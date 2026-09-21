import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type ForYouCard = {
  kind: "person" | "project" | "opportunity";
  href: string;
  title: string;
  subtitle: string;
  tags?: string[];
  matchLabel?: string;
  cta: string;
  imageUrl?: string | null;
};

const kindStyles: Record<
  ForYouCard["kind"],
  { label: string; className: string }
> = {
  person: {
    label: "PERSON",
    className: "bg-violet-500/15 text-violet-600 dark:text-violet-300",
  },
  project: {
    label: "PROJECT",
    className: "bg-croxane-orange/15 text-croxane-orange",
  },
  opportunity: {
    label: "OPPORTUNITY",
    className: "bg-sky-500/15 text-sky-600 dark:text-sky-300",
  },
};

export function ForYouSection({ cards }: { cards: ForYouCard[] }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-croxane-white">
          For you
        </h2>
        <Link
          href="/explore"
          className="text-sm text-croxane-muted transition-colors hover:text-croxane-white"
        >
          View all
        </Link>
      </div>

      {cards.length === 0 ? (
        <div className="croxane-card px-5 py-8 text-sm text-croxane-muted">
          No matches yet.{" "}
          <Link href="/explore" className="text-croxane-orange hover:underline">
            Discover people and projects
          </Link>{" "}
          to fill this space.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const kind = kindStyles[card.kind];
            return (
              <article
                key={`${card.kind}-${card.href}-${card.title}`}
                className="croxane-card flex flex-col overflow-hidden p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${kind.className}`}
                  >
                    {kind.label}
                  </span>
                  {card.matchLabel ? (
                    <span className="text-xs font-medium text-croxane-muted">
                      {card.matchLabel}
                    </span>
                  ) : null}
                </div>

                {card.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={card.imageUrl}
                    alt=""
                    className="mt-3 h-28 w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="mt-3 h-28 w-full rounded-xl bg-croxane-charcoal" />
                )}

                <h3 className="mt-3 font-display text-base font-semibold text-croxane-white">
                  {card.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-croxane-muted">
                  {card.subtitle}
                </p>
                {card.tags && card.tags.length > 0 ? (
                  <p className="mt-2 text-xs text-croxane-muted">
                    {card.tags.join(" · ")}
                  </p>
                ) : null}
                <Link
                  href={card.href}
                  className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl border border-croxane-border px-3 py-2 text-sm font-medium text-croxane-white transition-colors hover:bg-croxane-charcoal"
                >
                  {card.cta}
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export type DiscoveryItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  when?: string | null;
};

export function RecentDiscoveries({ items }: { items: DiscoveryItem[] }) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-display text-lg font-semibold text-croxane-white">
        Recent discoveries
      </h2>
      {items.length === 0 ? (
        <div className="croxane-card px-5 py-6 text-sm text-croxane-muted">
          Discoveries from your Passport will show up here.
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={item.href}
                className="croxane-card flex items-center gap-3 px-4 py-3 transition-colors hover:bg-croxane-charcoal/60"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-croxane-charcoal text-croxane-muted">
                  <SparklesMini />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-croxane-white">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-croxane-muted">
                    {item.description}
                  </span>
                  {item.when ? (
                    <span className="mt-1 block text-[11px] text-croxane-muted">
                      {item.when}
                    </span>
                  ) : null}
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-croxane-muted"
                  strokeWidth={1.75}
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SparklesMini() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      aria-hidden
    >
      <path d="M12 3l1.2 4.8L18 9l-4.8 1.2L12 15l-1.2-4.8L6 9l4.8-1.2L12 3z" />
    </svg>
  );
}

export function NetworkPulse({
  croxanes,
  activeProjects,
  newNeeds,
  discoveriesForYou,
}: {
  croxanes: number;
  activeProjects: number;
  newNeeds: number;
  discoveriesForYou: number;
}) {
  const stats = [
    { label: "Croxanes", value: croxanes },
    { label: "Active projects", value: activeProjects },
    { label: "New needs this week", value: newNeeds },
    { label: "Discoveries relevant to you", value: discoveriesForYou },
  ];

  return (
    <aside className="space-y-6">
      <div className="croxane-card p-5">
        <h2 className="font-display text-sm font-semibold tracking-wide text-croxane-white uppercase">
          Network pulse
        </h2>
        <dl className="mt-4 space-y-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="text-xs text-croxane-muted">{stat.label}</dt>
              <dd className="font-display text-2xl font-bold text-croxane-white">
                {stat.value.toLocaleString()}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  );
}

export function HomeFooterQuote() {
  return (
    <footer className="mt-14 pb-6 text-center">
      <p className="font-serif text-sm italic text-croxane-muted">
        Better questions. A more interesting world.
      </p>
    </footer>
  );
}
