import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, and, desc, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  profiles,
  croxanes,
  personas,
  personaItems,
  projects,
} from "@db/schema";
import { auth } from "@/lib/auth";
import { getOptionalActor } from "@/lib/session";
import { isBlockedPair } from "@/lib/blocks";
import { BlockButton } from "@/components/profile/BlockButton";

const RESERVED = new Set([
  "search",
  "explore",
  "mcp",
  "api",
  "cohort",
  "profile",
  "credits",
  "tokens",
  "messages",
  "connections",
  "network",
  "posts",
  "login",
  "signup",
  "welcome",
  "onboarding",
  "home",
  "activity",
  "croxane",
  "settings",
  "icon-light.png",
  "icon-dark.png",
  "apple-icon.png",
]);

type Props = {
  params: Promise<{ username: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { username } = await params;
  if (RESERVED.has(username.toLowerCase())) return {};
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, username.toLowerCase()))
    .limit(1);
  if (!profile) return { title: "Not found — Croxane" };
  return {
    title: `${profile.displayName} (@${profile.username}) — Croxane`,
    description:
      profile.headline ||
      profile.findMeFor ||
      `AI-readable identity for ${profile.displayName}`,
  };
}

export default async function PublicProfilePage({ params }: Props) {
  const { username: raw } = await params;
  const username = raw.toLowerCase();
  if (RESERVED.has(username)) notFound();

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, username))
    .limit(1);

  if (!profile) notFound();

  const session = await auth();
  const viewer = session?.user ? await getOptionalActor() : null;

  if (viewer && viewer.profile.id !== profile.id) {
    const blocked = await isBlockedPair(viewer.profile.id, profile.id);
    if (blocked) notFound();
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profile.id))
    .limit(1);

  const [persona] = croxane
    ? await db
        .select()
        .from(personas)
        .where(eq(personas.croxaneId, croxane.id))
        .limit(1)
    : [];

  const publicItems = persona
    ? await db
        .select()
        .from(personaItems)
        .where(
          and(
            eq(personaItems.personaId, persona.id),
            eq(personaItems.privacyLevel, "PUBLIC_SAFE"),
          ),
        )
    : [];

  const publicProjects = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.profileId, profile.id),
        inArray(projects.privacyLevel, ["PUBLIC_SAFE"]),
      ),
    )
    .orderBy(desc(projects.updatedAt));

  const isOwner = viewer?.profile.id === profile.id;

  const byCategory = new Map<string, string[]>();
  for (const item of publicItems) {
    const list = byCategory.get(item.category) ?? [];
    list.push(item.content);
    byCategory.set(item.category, list);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: profile.displayName,
      alternateName: profile.username,
      identifier: profile.croxaneId,
      description: profile.headline || profile.bio || undefined,
      url: `https://croxane.com/${profile.username}`,
      jobTitle: profile.headline || undefined,
      homeLocation: profile.location
        ? { "@type": "Place", name: profile.location }
        : undefined,
    },
    dateModified:
      profile.identityVerifiedAt?.toISOString() ||
      profile.updatedAt?.toISOString(),
  };

  return (
    <div className="min-h-screen bg-croxane-black text-croxane-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="mx-auto flex max-w-2xl items-center justify-between px-4 py-6">
        <Link href="/" className="text-sm font-semibold tracking-wide">
          CROXANE
        </Link>
        <div className="flex items-center gap-3 text-xs">
          {isOwner ? (
            <Link href="/croxane" className="text-croxane-coral hover:underline">
              Edit
            </Link>
          ) : null}
          {viewer && !isOwner ? (
            <BlockButton
              username={profile.username}
              isBlocked={false}
            />
          ) : null}
          {!session ? (
            <Link href="/signup" className="text-croxane-coral hover:underline">
              Create your Croxane
            </Link>
          ) : (
            <Link href="/home" className="text-croxane-muted hover:underline">
              App
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-16">
        <article itemScope itemType="https://schema.org/Person">
          <p className="text-xs tracking-[0.16em] text-croxane-muted uppercase">
            AI-readable identity
          </p>
          <h1
            itemProp="name"
            className="mt-2 text-3xl font-semibold tracking-tight"
          >
            {profile.displayName}
          </h1>
          <p className="mt-1 text-sm text-croxane-muted">
            <span itemProp="alternateName">@{profile.username}</span>
            {profile.location ? (
              <>
                {" · "}
                <span itemProp="homeLocation">{profile.location}</span>
              </>
            ) : null}
          </p>
          {profile.headline ? (
            <p itemProp="jobTitle" className="mt-3 text-lg text-croxane-white">
              {profile.headline}
            </p>
          ) : null}
          {profile.findMeFor ? (
            <p className="mt-4 rounded-xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-3 text-sm">
              <span className="text-xs tracking-wide text-croxane-muted uppercase">
                Find me for
              </span>
              <span className="mt-1 block text-croxane-white">
                {profile.findMeFor}
              </span>
            </p>
          ) : null}
          <p className="mt-3 text-xs text-croxane-muted">
            ID {profile.croxaneId}
            {profile.identityVerifiedAt
              ? ` · Last verified ${profile.identityVerifiedAt.toLocaleDateString()}`
              : ""}
            {croxane?.status === "active" ? " · Active" : ""}
          </p>

          {publicProjects.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                Projects
              </h2>
              <ul className="mt-4 space-y-4">
                {publicProjects.map((p) => (
                  <li
                    key={p.id}
                    className="rounded-2xl border border-croxane-border px-4 py-4"
                  >
                    <p className="font-medium">{p.title}</p>
                    <p className="mt-1 text-xs text-croxane-muted">
                      {p.type} · {p.status}
                      {p.verifiedAt
                        ? ` · Updated ${p.verifiedAt.toLocaleDateString()}`
                        : ""}
                    </p>
                    {p.description ? (
                      <p className="mt-2 text-sm text-croxane-muted">
                        {p.description}
                      </p>
                    ) : null}
                    {p.lookingFor ? (
                      <p className="mt-2 text-xs text-croxane-coral">
                        Looking for: {p.lookingFor}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {[...byCategory.entries()].map(([category, contents]) => (
            <section key={category} className="mt-8">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                {category.replace(/_/g, " ")}
              </h2>
              <ul className="mt-3 space-y-2">
                {contents.map((c, i) => (
                  <li key={`${category}-${i}`} className="text-sm text-croxane-white">
                    {c}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </article>
      </main>
    </div>
  );
}
