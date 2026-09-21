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
  networkConnections,
} from "@db/schema";
import { auth } from "@/lib/auth";
import { getOptionalActor } from "@/lib/session";
import { isBlockedPair } from "@/lib/blocks";
import { BlockButton } from "@/components/profile/BlockButton";
import { NetworkActions } from "@/components/network/NetworkActions";
import {
  getConnectionState,
  isPersonSaved,
} from "@/lib/network";
import { buildCroxaneSummary } from "@/lib/croxane-summary";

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
            inArray(personaItems.privacyLevel, [
              "PUBLIC_SAFE",
              "DISCOVERABLE",
            ]),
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
  const summary = buildCroxaneSummary(publicItems);
  const doingNow =
    summary.doingNow ||
    (publicProjects[0]
      ? `${publicProjects[0].status} · ${publicProjects[0].title}`
      : null);

  let connectionState: "none" | "pending_out" | "pending_in" | "connected" =
    "none";
  let saved = false;
  let connectionId: string | undefined;

  if (viewer && !isOwner) {
    connectionState = await getConnectionState(
      viewer.profile.id,
      profile.id,
    );
    saved = await isPersonSaved(viewer.profile.id, profile.id);
    if (connectionState === "pending_in") {
      const [row] = await db
        .select({ id: networkConnections.id })
        .from(networkConnections)
        .where(
          and(
            eq(networkConnections.requesterProfileId, profile.id),
            eq(networkConnections.recipientProfileId, viewer.profile.id),
            eq(networkConnections.status, "pending"),
          ),
        )
        .limit(1);
      connectionId = row?.id;
    }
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
            <Link href="/croxane" className="text-croxane-orange hover:underline">
              Edit
            </Link>
          ) : null}
          {viewer && !isOwner ? (
            <BlockButton username={profile.username} isBlocked={false} />
          ) : null}
          {!session ? (
            <Link href="/signup" className="text-croxane-orange hover:underline">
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
          <div className="flex items-start gap-5">
            {persona?.portraitImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={persona.portraitImageUrl}
                alt=""
                className="h-20 w-20 shrink-0 rounded-full border border-croxane-border object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-croxane-charcoal font-display text-2xl font-semibold text-croxane-muted">
                {(
                  profile.displayName.trim()[0] ||
                  profile.username[0] ||
                  "?"
                ).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <h1
                itemProp="name"
                className="font-display text-3xl font-bold tracking-tight"
              >
                {profile.displayName}
              </h1>
              <p className="mt-1 text-sm text-croxane-muted">
                {profile.headline ? (
                  <>
                    <span itemProp="jobTitle">{profile.headline}</span>
                    {" · "}
                  </>
                ) : null}
                <span itemProp="alternateName">@{profile.username}</span>
              </p>
            </div>
          </div>

          {doingNow ? (
            <div className="mt-8">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
                Doing now
              </p>
              <p className="mt-1.5 text-sm font-medium text-croxane-white">
                {doingNow}
              </p>
            </div>
          ) : null}

          {summary.interestedIn.length > 0 ? (
            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
                Interested in
              </p>
              <p className="mt-1.5 text-sm text-croxane-white">
                {summary.interestedIn.join(" · ")}
              </p>
            </div>
          ) : null}

          {summary.lookingFor.length > 0 ? (
            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
                Looking for
              </p>
              <p className="mt-1.5 text-sm text-croxane-white">
                {summary.lookingFor.join(" · ")}
              </p>
            </div>
          ) : null}

          {profile.findMeFor ? (
            <div className="mt-5">
              <p className="text-[11px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
                Find me for
              </p>
              <p className="mt-1.5 text-sm text-croxane-white">
                {profile.findMeFor}
              </p>
            </div>
          ) : null}

          {viewer && !isOwner ? (
            <NetworkActions
              mode="profile"
              targetProfileId={profile.id}
              connectionState={connectionState}
              saved={saved}
              connectionId={connectionId}
            />
          ) : null}

          {publicProjects.length > 0 ? (
            <section className="mt-10">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
                Projects
              </h2>
              <ul className="mt-4 space-y-3">
                {publicProjects.map((p) => (
                  <li
                    key={p.id}
                    className="rounded-2xl border border-croxane-border px-4 py-4"
                  >
                    <p className="font-medium text-croxane-white">{p.title}</p>
                    <p className="mt-1 text-xs capitalize text-croxane-muted">
                      {p.status}
                      {p.lookingFor ? ` · Looking for ${p.lookingFor}` : ""}
                    </p>
                    {p.description ? (
                      <p className="mt-2 text-sm text-croxane-muted">
                        {p.description}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
      </main>
    </div>
  );
}
