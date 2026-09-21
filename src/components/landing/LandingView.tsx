"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { LandingNav } from "@/components/landing/LandingNav";
import { COMMUNITY_PAGES, COMMUNITY_SLUGS } from "@/lib/community";
import "@/app/landing.css";

type LandingViewProps = {
  signedIn: boolean;
};

const HERO_PUNCHLINES = [
  "Who will you find today?",
  "What are others building?",
  "Who could help with your project?",
  "Where are the unexplored angles?",
  "What will your AI discover?",
  "Who shares your interests?",
  "Who is looking for someone like you?",
] as const;

const PLACEHOLDERS = [
  "Who is building something similar to what I'm working on…",
  "Find a designer open to collaborating on an early product…",
  "Find people near me who are into climbing and weekend trips…",
  "Who should I talk to about launching a creator tool…",
  "Find researchers exploring AI and consumer behavior…",
  "Find builders looking for a complementary cofounder…",
];

const MCP_CLIENTS = [
  { name: "Claude", src: "/logos/anthropic.svg" },
  { name: "ChatGPT", src: "/logos/openai.svg" },
  { name: "Cursor", src: "/logos/cursor.svg" },
  { name: "Zed", src: "/logos/zedindustries.svg" },
  { name: "Windsurf", src: "/logos/windsurf.svg" },
  { name: "VS Code", src: "/logos/visualstudiocode.svg" },
  { name: "GitHub Copilot", src: "/logos/githubcopilot.svg" },
  { name: "Gemini", src: "/logos/googlegemini.svg" },
  { name: "Cline", src: "/logos/cline.svg" },
  { name: "Continue", src: "/logos/continue.svg" },
] as const;

const DISCOVER_FACETS = [
  "People",
  "Projects",
  "Interests",
  "Skills",
  "Current work",
  "Intent",
] as const;

const DISCOVER_QUERIES = [
  "Who is working on something similar to my project?",
  "Find someone whose skills complement mine.",
  "What projects are emerging around AI education?",
  "Who should I talk to about what I'm building?",
  "Find people interested in the same things I am.",
] as const;

const BE_FOUND_ASKS = [
  "Who is Alex Morgan?",
  "What is Alex working on now?",
  "What is Alex building?",
  "Is Alex open to collaborations?",
] as const;

const CREATE_CHAT = [
  {
    role: "you" as const,
    text: "I've been building Sidekit — small AI helpers. Looking for a designer who gets early products.",
  },
  {
    role: "ai" as const,
    text: "Got it. You're a developer shipping AI tools, open to collaboration, interested in design partners.",
  },
  {
    role: "you" as const,
    text: "Yeah — and I climb on weekends if that matters.",
  },
];

const FOR_WHOM = [
  {
    who: "Builders",
    line: "Find people working on the same problem — or the missing piece.",
  },
  {
    who: "Creators",
    line: "Be discoverable for what you're making now, not just your follower count.",
  },
  {
    who: "Researchers",
    line: "Surface collaborators by intent and current work, not keyword bingo.",
  },
] as const;

type Mode = "mcp" | "search" | "create";
type ShowcaseTab = "discover" | "be-found" | "create";
type DemoPhase = "query" | "match" | "why";
type CreatePhase = "chat" | "profile";

const SHOWCASE: Record<
  ShowcaseTab,
  {
    label: string;
    title: string;
    body: string;
    cta: { href: string; label: string };
  }
> = {
  discover: {
    label: "Discover",
    title: "Ask across the network. Not just a list of profiles.",
    body: "Explore people, projects, interests, skills, current work and intent — with a clear why-match for what matters now.",
    cta: { href: "/search", label: "Explore people →" },
  },
  "be-found": {
    label: "Be found",
    title: "Be the profile AI finds.",
    body: "When someone asks their AI about you, Croxane can provide a current, structured profile you control — not just where you've been, what's relevant about you now.",
    cta: { href: "/signup", label: "Create your Croxane →" },
  },
  create: {
    label: "Create",
    title: "Your AI already knows a lot about you.",
    body: "Don't fill out another giant profile. Bring who you are and what you're working on — so AI can discover your work, not just your bio.",
    cta: { href: "/signup", label: "Create with AI →" },
  },
};

export function LandingView({ signedIn }: LandingViewProps) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("mcp");
  const [query, setQuery] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [punchlineIdx, setPunchlineIdx] = useState(0);
  const [showcase, setShowcase] = useState<ShowcaseTab>("discover");
  const [discoverQueryIdx, setDiscoverQueryIdx] = useState(0);
  const [demoPhase, setDemoPhase] = useState<DemoPhase>("query");
  const [beFoundAskIdx, setBeFoundAskIdx] = useState(0);
  const [beFoundReveal, setBeFoundReveal] = useState(false);
  const [beFoundCycle, setBeFoundCycle] = useState(0);
  const [createPhase, setCreatePhase] = useState<CreatePhase>("chat");
  const [createCycle, setCreateCycle] = useState(0);
  const [pending, startTransition] = useTransition();
  const [searchGateQuery, setSearchGateQuery] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const reduceMotion = useReducedMotion();
  const bubbleTransition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 420, damping: 36, mass: 0.7 };
  const fade = reduceMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const };

  useEffect(() => {
    if (signedIn && mode === "create") {
      setMode("mcp");
    }
  }, [signedIn, mode]);

  useEffect(() => {
    if (!signedIn || !searchGateQuery) return;
    const q = searchGateQuery;
    setSearchGateQuery(null);
    startTransition(() =>
      router.push(`/search?q=${encodeURIComponent(q)}`),
    );
  }, [signedIn, searchGateQuery, router]);

  useEffect(() => {
    if (!searchGateQuery) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSearchGateQuery(null);
    }
    window.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [searchGateQuery]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 4200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(() => {
      setPunchlineIdx((i) => (i + 1) % HERO_PUNCHLINES.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  useEffect(() => {
    if (showcase !== "discover") return;
    if (reduceMotion) {
      setDemoPhase("why");
      const id = window.setInterval(() => {
        setDiscoverQueryIdx((i) => (i + 1) % DISCOVER_QUERIES.length);
      }, 4200);
      return () => window.clearInterval(id);
    }

    setDemoPhase("query");
    const tMatch = window.setTimeout(() => setDemoPhase("match"), 700);
    const tWhy = window.setTimeout(() => setDemoPhase("why"), 1600);
    const tNext = window.setTimeout(() => {
      setDiscoverQueryIdx((i) => (i + 1) % DISCOVER_QUERIES.length);
    }, 4200);
    return () => {
      window.clearTimeout(tMatch);
      window.clearTimeout(tWhy);
      window.clearTimeout(tNext);
    };
  }, [showcase, discoverQueryIdx, reduceMotion]);

  useEffect(() => {
    if (showcase !== "be-found") return;
    if (reduceMotion) {
      setBeFoundAskIdx(BE_FOUND_ASKS.length - 1);
      setBeFoundReveal(true);
      return;
    }

    setBeFoundAskIdx(0);
    setBeFoundReveal(false);
    const timers = BE_FOUND_ASKS.map((_, i) =>
      window.setTimeout(() => setBeFoundAskIdx(i), 550 * (i + 1)),
    );
    const reveal = window.setTimeout(
      () => setBeFoundReveal(true),
      550 * (BE_FOUND_ASKS.length + 1) + 150,
    );
    const next = window.setTimeout(
      () => setBeFoundCycle((c) => c + 1),
      550 * (BE_FOUND_ASKS.length + 1) + 2800,
    );
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(reveal);
      window.clearTimeout(next);
    };
  }, [showcase, reduceMotion, beFoundCycle]);

  useEffect(() => {
    if (showcase !== "create") return;
    if (reduceMotion) {
      setCreatePhase("profile");
      return;
    }

    setCreatePhase("chat");
    const toProfile = window.setTimeout(() => setCreatePhase("profile"), 2800);
    const next = window.setTimeout(() => setCreateCycle((c) => c + 1), 6200);
    return () => {
      window.clearTimeout(toProfile);
      window.clearTimeout(next);
    };
  }, [showcase, reduceMotion, createCycle]);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim() || PLACEHOLDERS[placeholderIdx]!.replace(/…$/, "");
    if (!q) return;
    if (!signedIn) {
      setQuery(q);
      setSearchGateQuery(q);
      return;
    }
    startTransition(() =>
      router.push(`/search?q=${encodeURIComponent(q)}`),
    );
  }

  function continueSearchPath(q: string) {
    return `/search?q=${encodeURIComponent(q)}`;
  }

  const createHref = signedIn ? "/welcome" : "/signup";
  const mcpConnectHref = signedIn ? "/settings?section=mcp" : "/signup";
  const panel = SHOWCASE[showcase];
  const panelCtaHref =
    panel.cta.href === "/signup" ? createHref : panel.cta.href;

  return (
    <div className="landing landing-shell">
      <LandingNav signedIn={signedIn} />

      {/* First viewport: hero + MCP rail flush to 100svh */}
      <div className="landing-fold">
      <section className="landing-hero landing-hero-tool" aria-label="Introduction">
        <div className="landing-hero-tool-inner">
          <h1 className="landing-headline landing-headline-compact landing-hero-title">
            The <strong>network</strong> behind your AI
          </h1>
          <p className="landing-hero-support landing-hero-define">
            Built to discover people, projects, and possibilities relevant to
            you.
          </p>
          <p
            className="landing-hero-support landing-hero-punchline"
            aria-live="polite"
          >
            <span className="landing-hero-punchline-slot">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={HERO_PUNCHLINES[punchlineIdx]}
                  className="landing-hero-punchline-line"
                  initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  {HERO_PUNCHLINES[punchlineIdx]}
                </motion.span>
              </AnimatePresence>
            </span>
          </p>

          <div className="landing-hub" data-mode={mode}>
            {mode === "mcp" ? (
              <div className="landing-hub-panel">
                {signedIn ? (
                  <>
                    <p className="landing-hub-kicker">MCP</p>
                    <p className="landing-hub-panel-title">
                      Connect your AI to your Croxane
                    </p>
                    <p className="landing-hub-panel-body">
                      Create a personal key, paste it into Cursor or Claude, and
                      your AI searches the network as you.
                    </p>
                    <div className="landing-hub-panel-actions">
                      <Link
                        href={mcpConnectHref}
                        className="landing-btn landing-btn-primary"
                      >
                        Connect MCP →
                      </Link>
                      <Link href="/mcp" className="landing-hub-text-link">
                        Setup guide
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="landing-hub-kicker">MCP</p>
                    <p className="landing-hub-panel-title">
                      Connect after you create
                    </p>
                    <p className="landing-hub-panel-body">
                      Your AI needs your Croxane first. Create one, unlock a
                      personal key, then ask Cursor, Claude, or ChatGPT.
                    </p>
                    <p className="landing-hub-path" aria-label="How it works">
                      <span>Create</span>
                      <span className="landing-hub-path-sep" aria-hidden="true">
                        →
                      </span>
                      <span>Key</span>
                      <span className="landing-hub-path-sep" aria-hidden="true">
                        →
                      </span>
                      <span>Ask</span>
                    </p>
                    <div className="landing-hub-panel-actions">
                      <Link
                        href={mcpConnectHref}
                        className="landing-btn landing-btn-primary"
                      >
                        Create your Croxane →
                      </Link>
                      <Link href={createHref} className="landing-hub-text-link">
                        Sign up
                      </Link>
                    </div>
                  </>
                )}
              </div>
            ) : mode === "search" ? (
              <form onSubmit={onSearch} className="landing-hub-form">
                <textarea
                  ref={inputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  rows={2}
                  placeholder={PLACEHOLDERS[placeholderIdx]}
                  className="landing-hub-input"
                  maxLength={400}
                  aria-label="Try an example search"
                />
                <div className="landing-hub-actions">
                  <button
                    type="submit"
                    disabled={pending}
                    className="landing-btn landing-btn-accent"
                  >
                    {pending ? "Searching…" : "Try an example →"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="landing-hub-panel">
                <p className="landing-hub-kicker">Croxane</p>
                <p className="landing-hub-panel-title">
                  Your identity for AI
                </p>
                <p className="landing-hub-panel-body">
                  Import from ChatGPT or Claude, or write it yourself. You
                  approve every piece before it goes live.
                </p>
                <div className="landing-hub-panel-actions">
                  <Link
                    href={createHref}
                    className="landing-btn landing-btn-primary"
                  >
                    Create my Croxane →
                  </Link>
                  <Link href={createHref} className="landing-hub-text-link">
                    Sign up
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="landing-mode-chips" role="tablist" aria-label="Modes">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "mcp"}
              className={`landing-mode-chip${mode === "mcp" ? " is-active" : ""}`}
              onClick={() => setMode("mcp")}
            >
              Connect MCP
              {mode === "mcp" ? (
                <motion.span
                  layoutId="landing-mode-underline"
                  className="landing-mode-chip-bar"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 36 }
                  }
                />
              ) : null}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "search"}
              className={`landing-mode-chip${mode === "search" ? " is-active" : ""}`}
              onClick={() => setMode("search")}
            >
              Try an example
              {mode === "search" ? (
                <motion.span
                  layoutId="landing-mode-underline"
                  className="landing-mode-chip-bar"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 420, damping: 36 }
                  }
                />
              ) : null}
            </button>
            {!signedIn ? (
              <button
                type="button"
                role="tab"
                aria-selected={mode === "create"}
                className={`landing-mode-chip${mode === "create" ? " is-active" : ""}`}
                onClick={() => setMode("create")}
              >
                Create Croxane
                {mode === "create" ? (
                  <motion.span
                    layoutId="landing-mode-underline"
                    className="landing-mode-chip-bar"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 36 }
                    }
                  />
                ) : null}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      <section
        className="landing-mcp-rail"
        aria-label="AI clients that connect through MCP"
      >
        <div className="landing-mcp-rail-inner">
          <div className="landing-mcp-marquee" aria-hidden="true">
            <div className="landing-mcp-track">
              {[0, 1].map((copy) => (
                <ul key={copy} className="landing-mcp-logos">
                  {MCP_CLIENTS.map((client) => (
                    <li key={`${copy}-${client.name}`} className="landing-mcp-logo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={client.src}
                        alt=""
                        width={22}
                        height={22}
                        className="landing-mcp-icon"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="landing-mcp-name">{client.name}</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
          <p className="landing-mcp-rail-note">
            <Link href="/mcp">Connect via MCP</Link>
            <span aria-hidden> · </span>
            Works with any MCP-ready AI
          </p>
        </div>
      </section>
      </div>

      <section className="landing-forwhom" aria-label="Who Croxane is for">
        <p className="landing-dual-label">For whom</p>
        <ul className="landing-forwhom-list">
          {FOR_WHOM.map((item) => (
            <li key={item.who}>
              <p className="landing-forwhom-who">{item.who}</p>
              <p className="landing-forwhom-line">{item.line}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="landing-showcase">
        <div
          className="landing-showcase-tabs"
          role="tablist"
          aria-label="What Croxane does"
        >
          {(Object.keys(SHOWCASE) as ShowcaseTab[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={showcase === id}
              className={`landing-showcase-tab${showcase === id ? " is-active" : ""}`}
              onClick={() => setShowcase(id)}
            >
              {showcase === id ? (
                <motion.span
                  layoutId="landing-showcase-bubble"
                  className="landing-showcase-bubble"
                  transition={bubbleTransition}
                />
              ) : null}
              <span className="landing-showcase-tab-label">
                {SHOWCASE[id].label}
              </span>
            </button>
          ))}
        </div>

        <div className="landing-showcase-panel" role="tabpanel">
          <div className="landing-showcase-copy">
            <h2 className="landing-showcase-title">{panel.title}</h2>
            <p className="landing-showcase-body">{panel.body}</p>
            <Link href={panelCtaHref} className="landing-showcase-link">
              {panel.cta.label}
            </Link>
          </div>

          <div className="landing-showcase-visual">
            {showcase === "discover" ? (
              <article className="landing-demo-card landing-demo-card-in-panel">
                <ul className="landing-facet-row" aria-label="Network facets">
                  {DISCOVER_FACETS.map((facet) => (
                    <li key={facet}>{facet}</li>
                  ))}
                </ul>
                <div className="landing-demo-query-slot" aria-live="polite">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={DISCOVER_QUERIES[discoverQueryIdx]}
                      className="landing-demo-query-mini"
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                      transition={fade}
                    >
                      “{DISCOVER_QUERIES[discoverQueryIdx]}”
                    </motion.p>
                  </AnimatePresence>
                </div>
                <motion.div
                  initial={false}
                  animate={{
                    opacity: demoPhase === "query" ? 0.35 : 1,
                    y: demoPhase === "query" && !reduceMotion ? 10 : 0,
                  }}
                  transition={fade}
                >
                  <header className="landing-demo-card-head">
                    <h3 className="landing-demo-name">Maya Chen</h3>
                    <p className="landing-demo-roles">Developer · AI Builder</p>
                  </header>
                  <dl className="landing-demo-dl">
                    <div>
                      <dt>Currently</dt>
                      <dd>Building small AI tools</dd>
                    </div>
                    <div>
                      <dt>Project</dt>
                      <dd>Sidekit — lightweight AI helpers</dd>
                    </div>
                    <div>
                      <dt>Looking for</dt>
                      <dd>An interesting side project</dd>
                    </div>
                  </dl>
                </motion.div>
                <motion.div
                  className="landing-demo-why"
                  initial={false}
                  animate={{
                    opacity: demoPhase === "why" ? 1 : 0.25,
                    y: demoPhase === "why" || reduceMotion ? 0 : 8,
                  }}
                  transition={fade}
                >
                  <p className="landing-dual-label">Why this matches</p>
                  <p>
                    Complementary skills, active on a related project, and
                    currently looking for the kind of collaboration you
                    described.
                  </p>
                </motion.div>
              </article>
            ) : null}

            {showcase === "be-found" ? (
              <div className="landing-befound">
                <div className="landing-befound-asks">
                  <p className="landing-dual-label">Someone asks their AI</p>
                  <ul>
                    {BE_FOUND_ASKS.map((ask, i) => (
                      <motion.li
                        key={ask}
                        className={
                          i === beFoundAskIdx
                            ? "landing-befound-ask is-active"
                            : "landing-befound-ask"
                        }
                        animate={{
                          opacity:
                            i <= beFoundAskIdx || reduceMotion ? 1 : 0.35,
                          x:
                            i === beFoundAskIdx && !reduceMotion ? 4 : 0,
                        }}
                        transition={fade}
                      >
                        “{ask}”
                      </motion.li>
                    ))}
                  </ul>
                </div>
                <p className="landing-befound-flow" aria-hidden>
                  ↓ AI can access Croxane ↓
                </p>
                <motion.article
                  className="landing-demo-card landing-demo-card-in-panel"
                  initial={false}
                  animate={{
                    opacity: beFoundReveal ? 1 : 0.2,
                    y: beFoundReveal || reduceMotion ? 0 : 12,
                  }}
                  transition={fade}
                >
                  <header className="landing-demo-card-head">
                    <h3 className="landing-demo-name">Alex Morgan</h3>
                    <p className="landing-demo-roles">Product Designer</p>
                  </header>
                  <dl className="landing-demo-dl">
                    <div>
                      <dt>Currently</dt>
                      <dd>Building a new design tool</dd>
                    </div>
                    <div>
                      <dt>Project</dt>
                      <dd>Project Atlas</dd>
                    </div>
                    <div>
                      <dt>Interested in</dt>
                      <dd>AI · Product design · Creative tools</dd>
                    </div>
                    <div>
                      <dt>Open to</dt>
                      <dd>Early-stage collaborations</dd>
                    </div>
                  </dl>
                  <p className="landing-fields-note">Updated recently</p>
                </motion.article>
              </div>
            ) : null}

            {showcase === "create" ? (
              <div className="landing-create-card">
                <div className="landing-create-stage" aria-live="polite">
                  <AnimatePresence mode="wait">
                    {createPhase === "chat" ? (
                      <motion.div
                        key="chat"
                        className="landing-create-chat"
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reduceMotion ? undefined : { opacity: 0, y: -8 }
                        }
                        transition={fade}
                      >
                        <p className="landing-dual-label">Your AI</p>
                        <ul className="landing-create-chat-list">
                          {CREATE_CHAT.map((msg, i) => (
                            <motion.li
                              key={msg.text}
                              className={`landing-create-bubble is-${msg.role}`}
                              initial={
                                reduceMotion
                                  ? false
                                  : { opacity: 0, y: 8 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                ...fade,
                                delay: reduceMotion ? 0 : 0.15 * i,
                              }}
                            >
                              <span className="landing-create-bubble-role">
                                {msg.role === "you" ? "You" : "AI"}
                              </span>
                              {msg.text}
                            </motion.li>
                          ))}
                        </ul>
                        <p className="landing-fields-note">
                          Messy context → structured Croxane
                        </p>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="profile"
                        className="landing-create-result"
                        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          reduceMotion ? undefined : { opacity: 0, y: -8 }
                        }
                        transition={fade}
                      >
                        <p className="landing-dual-label">Your Croxane</p>
                        <header className="landing-demo-card-head">
                          <h3 className="landing-demo-name">You</h3>
                          <p className="landing-demo-roles">
                            Developer · AI Builder
                          </p>
                        </header>
                        <dl className="landing-demo-dl">
                          <div>
                            <dt>Currently</dt>
                            <dd>Building Sidekit</dd>
                          </div>
                          <div>
                            <dt>Looking for</dt>
                            <dd>Designer for early products</dd>
                          </div>
                          <div>
                            <dt>Also</dt>
                            <dd>Climbing · weekend trips</dd>
                          </div>
                        </dl>
                        <div
                          className="landing-privacy-pills"
                          aria-label="Privacy"
                        >
                          <span>Public</span>
                          <span>Discoverable</span>
                          <span>Private</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <Link href={createHref} className="landing-btn landing-btn-accent">
                  Create your Croxane
                </Link>
                <p className="landing-manual-note">
                  <Link href={createHref}>Or build it manually.</Link>
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="landing-closing">
        <h2 className="landing-closing-title">
          Create yours in under a minute.
        </h2>
        <p className="landing-closing-body">
          Bring what your AI already knows — review it, set privacy, publish.
        </p>
        <div className="landing-cta-row landing-closing-cta">
          <Link href={createHref} className="landing-btn landing-btn-accent">
            Create your Croxane
          </Link>
          <Link href="/search" className="landing-btn landing-btn-ghost">
            Explore people
          </Link>
        </div>
      </section>

      <footer className="landing-site-footer">
        <div className="landing-footer-grid">
          <div className="landing-footer-brand-block">
            <p className="landing-footer-logo">Croxane</p>
            <p className="landing-footer-tagline">
              The profile you create for AI.
            </p>
          </div>

          <div className="landing-footer-col">
            <p className="landing-footer-col-title">Product</p>
            <Link href="/#how">How it works</Link>
            <Link href="/search">Explore people</Link>
            <Link href="/pricing">Pricing</Link>
          </div>

          <div className="landing-footer-col">
            <p className="landing-footer-col-title">Community</p>
            {COMMUNITY_SLUGS.map((slug) => (
              <Link key={slug} href={`/community/${slug}`}>
                {COMMUNITY_PAGES[slug].label}
              </Link>
            ))}
          </div>

          <div className="landing-footer-col">
            <p className="landing-footer-col-title">For AI</p>
            <Link href="/mcp">MCP</Link>
            <Link href="/search">Search the network</Link>
          </div>

          <div className="landing-footer-col">
            <p className="landing-footer-col-title">Account</p>
            {signedIn ? (
              <Link href="/croxane">Open app</Link>
            ) : (
              <>
                <Link href="/login">Log in</Link>
                <Link href="/signup">Sign up</Link>
              </>
            )}
          </div>
        </div>

        <div className="landing-footer-story-row">
          <div>
            <p className="landing-footer-why-label">Why Croxane?</p>
            <p className="landing-footer-why">
              Croxane comes from Cyrano and Roxane. Cyrano had the words. Roxane
              was worth reaching. Now AI can help people find one another.
            </p>
          </div>
          <p className="landing-footer-copy">
            © {new Date().getFullYear()} Croxane
          </p>
        </div>
      </footer>

      {searchGateQuery && !signedIn ? (
        <div
          className="landing-gate-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-gate-title"
          onClick={() => setSearchGateQuery(null)}
        >
          <div
            className="landing-gate-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="landing-gate-close"
              aria-label="Close"
              onClick={() => {
                setSearchGateQuery(null);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            >
              ×
            </button>
            <p className="landing-hub-kicker">Search</p>
            <p id="landing-gate-title" className="landing-hub-panel-title">
              Sign up to run this search
            </p>
            <p className="landing-hub-panel-body">
              Create your account and we&apos;ll continue with your prompt right
              away.
            </p>
            <p className="landing-hub-prompt-preview">
              “{searchGateQuery}”
            </p>
            <div className="landing-hub-panel-actions">
              <Link
                href={`/signup?next=${encodeURIComponent(continueSearchPath(searchGateQuery))}`}
                className="landing-btn landing-btn-primary"
              >
                Sign up to continue →
              </Link>
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(continueSearchPath(searchGateQuery))}`}
                className="landing-hub-text-link"
              >
                Log in
              </Link>
            </div>
            <button
              type="button"
              className="landing-hub-edit-prompt"
              onClick={() => {
                setSearchGateQuery(null);
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
            >
              Edit prompt
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
