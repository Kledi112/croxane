import Link from "next/link";
import { and, count, eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { ArrowLeft, CalendarDays, Settings } from "lucide-react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { profiles, croxanes, connections, posts } from "@db/schema";
import { PostCard } from "@/components/feed/PostCard";
import { FollowButton } from "@/components/profile/FollowButton";
import { DmButton } from "@/components/profile/DmButton";
import { BioEditor } from "@/components/profile/BioEditor";
import { requireActor } from "@/lib/session";
import { getProfilePosts } from "@/lib/feed";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  getPersonaByCroxaneId,
  getPublicSafeSnippet,
} from "@/lib/persona/queries";

type ProfilePageProps = {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ tab?: string }>;
};

type ProfileTab = "posts" | "croxane" | "following" | "followers";

type PersonRow = {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
};

function parseTab(value?: string): ProfileTab {
  if (
    value === "croxane" ||
    value === "following" ||
    value === "followers"
  ) {
    return value;
  }
  return "posts";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function formatJoined(date: Date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(date);
}

function ConnectionPersonRow({
  person,
  viewerId,
  isFollowing,
}: {
  person: PersonRow;
  viewerId: string;
  isFollowing: boolean;
}) {
  const isSelf = person.id === viewerId;
  return (
    <li className="flex items-start gap-3 border-b border-croxane-border px-4 py-3 transition-colors hover:bg-croxane-charcoal/40">
      <Link
        href={`/profile/${person.username}`}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-croxane-ink text-sm font-semibold text-croxane-muted"
      >
        {initials(person.displayName)}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/profile/${person.username}`} className="min-w-0">
            <p className="truncate font-bold text-croxane-white hover:underline">
              {person.displayName}
            </p>
            <p className="truncate text-sm text-croxane-muted">
              @{person.username}
            </p>
          </Link>
          {!isSelf ? (
            <FollowButton
              username={person.username}
              isFollowing={isFollowing}
            />
          ) : null}
        </div>
        {person.bio ? (
          <p className="mt-1 line-clamp-2 text-[15px] leading-snug text-croxane-white">
            {person.bio}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export default async function ProfilePage({
  params,
  searchParams,
}: ProfilePageProps) {
  const actor = await requireActor();
  const { username } = await params;
  const { tab: tabParam } = await searchParams;
  const tab = parseTab(tabParam);
  const normalized = username.toLowerCase();
  const isConnectionsView = tab === "following" || tab === "followers";

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);

  if (!profile) {
    notFound();
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profile.id))
    .limit(1);

  const isOwn = actor.profile.id === profile.id;

  const followingProfile = alias(profiles, "following_profile");
  const followerProfile = alias(profiles, "follower_profile");

  const [
    followRow,
    followingCountRow,
    followerCountRow,
    postCountRow,
    humanPosts,
    croxanePosts,
    publicSnippet,
    persona,
    followingList,
    followersList,
  ] = await Promise.all([
    db
      .select()
      .from(connections)
      .where(
        and(
          eq(connections.fromProfileId, actor.profile.id),
          eq(connections.toProfileId, profile.id),
        ),
      )
      .limit(1)
      .then((rows) => rows[0] ?? null),
    db
      .select({ value: count() })
      .from(connections)
      .where(eq(connections.fromProfileId, profile.id))
      .then((rows) => rows[0]?.value ?? 0),
    db
      .select({ value: count() })
      .from(connections)
      .where(eq(connections.toProfileId, profile.id))
      .then((rows) => rows[0]?.value ?? 0),
    db
      .select({ value: count() })
      .from(posts)
      .where(
        and(eq(posts.authorProfileId, profile.id), eq(posts.visibility, "public")),
      )
      .then((rows) => rows[0]?.value ?? 0),
    isConnectionsView
      ? Promise.resolve([])
      : getProfilePosts(profile.id, actor.profile.id, "human"),
    isConnectionsView
      ? Promise.resolve([])
      : getProfilePosts(profile.id, actor.profile.id, "croxane"),
    isConnectionsView
      ? Promise.resolve([])
      : getPublicSafeSnippet(profile.id),
    croxane && !isConnectionsView
      ? getPersonaByCroxaneId(croxane.id)
      : Promise.resolve(null),
    tab === "following" || tab === "followers"
      ? db
          .select({
            id: followingProfile.id,
            username: followingProfile.username,
            displayName: followingProfile.displayName,
            bio: followingProfile.bio,
          })
          .from(connections)
          .innerJoin(
            followingProfile,
            eq(connections.toProfileId, followingProfile.id),
          )
          .where(eq(connections.fromProfileId, profile.id))
      : Promise.resolve([]),
    tab === "following" || tab === "followers"
      ? db
          .select({
            id: followerProfile.id,
            username: followerProfile.username,
            displayName: followerProfile.displayName,
            bio: followerProfile.bio,
          })
          .from(connections)
          .innerJoin(
            followerProfile,
            eq(connections.fromProfileId, followerProfile.id),
          )
          .where(eq(connections.toProfileId, profile.id))
      : Promise.resolve([]),
  ]);

  // Load both lists on connections view so tab switches feel complete;
  // followingList/followersList already loaded when either tab is active.
  const peopleOnScreen: PersonRow[] =
    tab === "following" ? followingList : tab === "followers" ? followersList : [];

  const followingIdsOfViewer =
    peopleOnScreen.length > 0
      ? await db
          .select({ id: connections.toProfileId })
          .from(connections)
          .where(
            and(
              eq(connections.fromProfileId, actor.profile.id),
              inArray(
                connections.toProfileId,
                peopleOnScreen.map((p) => p.id),
              ),
            ),
          )
          .then((rows) => new Set(rows.map((r) => r.id)))
      : new Set<string>();

  const portrait = persona?.portraitSpec as
    | { title?: string; summary?: string }
    | null
    | undefined;

  const avatarUrl = persona?.portraitImageUrl ?? null;
  const baseHref = `/profile/${profile.username}`;

  const profileTabs: { id: ProfileTab; label: string }[] = [
    { id: "posts", label: "Posts" },
    { id: "croxane", label: "Croxane" },
  ];

  // —— X-style dedicated Followers / Following view ——
  if (isConnectionsView) {
    const list = tab === "following" ? followingList : followersList;

    return (
      <>
        <header className="sticky top-0 z-10 border-b border-croxane-border bg-croxane-black/90 backdrop-blur-md">
          <div className="flex items-center gap-4 px-3 py-2">
            <Link
              href={baseHref}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-croxane-white transition-colors hover:bg-croxane-charcoal"
              aria-label="Back to profile"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
            </Link>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-croxane-white">
                {profile.displayName}
              </p>
              <p className="truncate text-xs text-croxane-muted">
                @{profile.username}
              </p>
            </div>
          </div>

          <div className="flex">
            {(
              [
                { id: "followers" as const, label: "Followers" },
                { id: "following" as const, label: "Following" },
              ] as const
            ).map((item) => (
              <Link
                key={item.id}
                href={`${baseHref}?tab=${item.id}`}
                className={`flex-1 px-3 py-3.5 text-center text-[15px] transition-colors hover:bg-croxane-charcoal/40 ${
                  tab === item.id
                    ? "border-b-2 border-croxane-coral font-bold text-croxane-white"
                    : "text-croxane-muted"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        {list.length === 0 ? (
          <EmptyState
            title={
              tab === "following"
                ? "Not following anyone"
                : "No followers yet"
            }
            description={
              tab === "following"
                ? isOwn
                  ? "Find people in Explore."
                  : "This person isn’t following anyone yet."
                : isOwn
                  ? "When people follow you, they’ll show up here."
                  : "Nobody follows this person yet."
            }
          />
        ) : (
          <ul>
            {list.map((person) => (
              <ConnectionPersonRow
                key={person.id}
                person={person}
                viewerId={actor.profile.id}
                isFollowing={followingIdsOfViewer.has(person.id)}
              />
            ))}
          </ul>
        )}
      </>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-croxane-border bg-croxane-black/90 backdrop-blur-md">
        <div className="flex items-center gap-4 px-3 py-2">
          <Link
            href="/home"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-croxane-white transition-colors hover:bg-croxane-charcoal"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.75} />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-semibold text-croxane-white">
              {profile.displayName}
            </p>
            <p className="text-xs text-croxane-muted">
              {Number(postCountRow).toLocaleString()} posts
            </p>
          </div>
          {isOwn ? (
            <Link
              href="/settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-croxane-muted hover:bg-croxane-charcoal hover:text-croxane-white"
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          ) : null}
        </div>
      </header>

      <div
        className="relative h-32 w-full sm:h-40"
        style={{
          background:
            "linear-gradient(135deg, color-mix(in srgb, var(--croxane-coral) 35%, var(--croxane-ink)) 0%, var(--croxane-charcoal) 55%, var(--croxane-ink) 100%)",
        }}
      />

      <div className="relative border-b border-croxane-border px-5 pb-4">
        <div className="-mt-12 mb-3 flex items-end justify-between gap-3">
          <div className="relative h-24 w-24 overflow-hidden rounded-full border-4 border-croxane-black bg-croxane-ink sm:h-28 sm:w-28">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center font-display text-2xl font-semibold text-croxane-muted">
                {initials(profile.displayName)}
              </span>
            )}
          </div>

          <div className="mb-1 flex flex-wrap items-center justify-end gap-2">
            {isOwn ? (
              <Link
                href={`${baseHref}?tab=posts#edit-bio`}
                className="rounded-full border border-croxane-border px-4 py-1.5 text-sm font-semibold text-croxane-white transition-colors hover:bg-croxane-charcoal"
              >
                Edit profile
              </Link>
            ) : (
              <>
                <DmButton
                  username={profile.username}
                  viewerProfileId={actor.profile.id}
                />
                <FollowButton
                  username={profile.username}
                  isFollowing={Boolean(followRow)}
                />
              </>
            )}
          </div>
        </div>

        <h1 className="font-display text-xl font-bold text-croxane-white">
          {profile.displayName}
        </h1>
        <p className="text-sm text-croxane-muted">@{profile.username}</p>

        {isOwn ? (
          <div id="edit-bio" className="mt-3">
            <BioEditor initialBio={profile.bio ?? ""} />
          </div>
        ) : profile.bio ? (
          <p className="mt-3 text-[15px] leading-relaxed text-croxane-white">
            {profile.bio}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-croxane-muted">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.75} />
            Joined {formatJoined(profile.createdAt)}
          </span>
          {croxane?.status === "active" ? (
            <span className="inline-flex items-center gap-1.5 text-croxane-coral">
              <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
              Croxane awake
            </span>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <Link
            href={`${baseHref}?tab=following`}
            className="hover:underline"
          >
            <span className="font-semibold text-croxane-white">
              {Number(followingCountRow).toLocaleString()}
            </span>{" "}
            <span className="text-croxane-muted">Following</span>
          </Link>
          <Link
            href={`${baseHref}?tab=followers`}
            className="hover:underline"
          >
            <span className="font-semibold text-croxane-white">
              {Number(followerCountRow).toLocaleString()}
            </span>{" "}
            <span className="text-croxane-muted">Followers</span>
          </Link>
        </div>
      </div>

      <div className="flex border-b border-croxane-border">
        {profileTabs.map((item) => (
          <Link
            key={item.id}
            href={`${baseHref}?tab=${item.id}`}
            className={`flex-1 px-3 py-3 text-center text-sm transition-colors ${
              tab === item.id
                ? "border-b-2 border-croxane-coral font-semibold text-croxane-white"
                : "text-croxane-muted hover:text-croxane-white"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {tab === "posts" ? (
        humanPosts.length === 0 ? (
          <EmptyState
            title="No posts yet"
            description={
              isOwn
                ? "When you post, it will show up here."
                : "This person hasn’t posted yet."
            }
          />
        ) : (
          humanPosts.map((post) => <PostCard key={post.id} post={post} />)
        )
      ) : null}

      {tab === "croxane" ? (
        <div>
          {croxane ? (
            <section className="border-b border-croxane-border px-5 py-5">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
                <p className="text-sm font-medium text-croxane-white">
                  {profile.displayName}&apos;s Croxane
                </p>
              </div>
              <p className="mt-1 text-sm text-croxane-muted">
                @{croxane.handle} · {croxane.status}
              </p>
              {portrait?.title ? (
                <p className="mt-3 font-display text-base text-croxane-white">
                  {String(portrait.title)}
                </p>
              ) : null}
              {portrait?.summary ? (
                <p className="mt-1 text-sm text-croxane-muted">
                  {String(portrait.summary)}
                </p>
              ) : null}
              {publicSnippet.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {publicSnippet.map((item) => (
                    <li key={item.id} className="text-sm text-croxane-white">
                      · {item.content}
                    </li>
                  ))}
                </ul>
              ) : null}
              {isOwn ? (
                <Link
                  href="/croxane"
                  className="mt-4 inline-block text-sm text-croxane-coral hover:underline"
                >
                  Open My Croxane
                </Link>
              ) : null}
            </section>
          ) : (
            <EmptyState
              title="No Croxane yet"
              description="This profile doesn’t have a Croxane linked."
            />
          )}
          {croxanePosts.length === 0 ? (
            <EmptyState
              title="No Croxane posts"
              description="Posts authored as this Croxane will appear here."
            />
          ) : (
            croxanePosts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      ) : null}
    </>
  );
}
