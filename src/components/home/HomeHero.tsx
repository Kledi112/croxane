"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState, useTransition } from "react";
import {
  ArrowRight,
  MessageSquareText,
  Search,
  Sparkles,
  Users,
} from "lucide-react";

type HomeHeroProps = {
  title: string;
  summary: string;
  imageUrl: string | null;
  active: boolean;
  firstName: string;
};

export function HomeHero({
  title,
  summary,
  imageUrl,
  active,
  firstName,
}: HomeHeroProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  function onAsk(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    const href = q
      ? `/croxane/ask?q=${encodeURIComponent(q)}`
      : "/croxane/ask";
    startTransition(() => {
      router.push(href);
    });
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-3xl tracking-tight text-croxane-white md:text-4xl">
          Hello, {firstName}
        </h1>
        <p className="mt-1 text-sm text-croxane-muted md:text-base">
          {active ? "Your Croxane is ready." : "Awaken your Croxane to continue."}
        </p>
      </header>

      <div className="croxane-card overflow-hidden p-5 md:p-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-stretch">
          <div className="relative mx-auto aspect-square w-full max-w-[220px] shrink-0 overflow-hidden rounded-2xl bg-croxane-charcoal md:mx-0 md:w-[240px]">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-croxane-ink to-croxane-black">
                <Sparkles className="h-10 w-10 text-croxane-muted" />
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl text-croxane-white md:text-3xl">
                {title}
              </h2>
              {active ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-croxane-green-soft px-2.5 py-1 text-[11px] font-semibold text-croxane-green">
                  <span className="h-1.5 w-1.5 rounded-full bg-croxane-green" />
                  Current
                </span>
              ) : null}
            </div>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-croxane-muted">
              {summary}
            </p>

            <form onSubmit={onAsk} className="mt-5">
              <label className="sr-only" htmlFor="home-ask">
                Ask your Croxane
              </label>
              <div className="flex items-center gap-2 rounded-full border border-croxane-border bg-croxane-black px-4 py-2.5">
                <input
                  id="home-ask"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask your Croxane anything..."
                  className="min-w-0 flex-1 bg-transparent text-sm text-croxane-white outline-none placeholder:text-croxane-muted"
                />
                <button
                  type="submit"
                  disabled={pending}
                  aria-label="Ask"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background disabled:opacity-50"
                >
                  <ArrowRight className="h-4 w-4" strokeWidth={2} />
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              <QuickPill href="/explore" icon={Users} label="Find people" />
              <QuickPill
                href="/explore"
                icon={Search}
                label="Explore opportunities"
              />
              <QuickPill
                href={`/croxane/ask?q=${encodeURIComponent("Give me honest feedback on what I'm building right now.")}`}
                icon={MessageSquareText}
                label="Get feedback"
              />
              <QuickPill
                href={`/croxane/ask?q=${encodeURIComponent("Summarize my week based on what you know about me.")}`}
                icon={Sparkles}
                label="Summarize my week"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function QuickPill({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: typeof Users;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-full border border-croxane-border bg-croxane-card px-3 py-1.5 text-xs font-medium text-croxane-white transition-colors hover:border-croxane-orange/40 hover:bg-croxane-charcoal"
    >
      <Icon className="h-3.5 w-3.5 text-croxane-muted" strokeWidth={1.75} />
      {label}
    </Link>
  );
}
