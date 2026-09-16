import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PostCard } from "@/components/feed/PostCard";
import { FollowButton } from "@/components/profile/FollowButton";
import {
  ExploreTabs,
  parseExploreTab,
} from "@/components/explore/ExploreTabs";
import { requireActor } from "@/lib/session";
import { getExplorePosts, getExploreProfiles } from "@/lib/feed";
import { getPendingRecommendationCount } from "@/lib/recommendations";

type ExplorePageProps = {
  searchParams: Promise<{ tab?: string }>;
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

export default async function ExplorePage({ searchParams }: ExplorePageProps) {
  const actor = await requireActor();
  const params = await searchParams;
  const tab = parseExploreTab(params.tab);

  const [recentPosts, people, pendingCount] = await Promise.all([
    getExplorePosts(actor.profile.id),
    getExploreProfiles(actor.profile.id),
    getPendingRecommendationCount(actor.profile.id),
  ]);

  return (
    <>
      <PageHeader title="Explore" subtitle="Discover people and posts" />
      <ExploreTabs active={tab} />

      {tab === "recommended" ? (
        <>
          {pendingCount > 0 ? (
            <div className="border-b border-croxane-border px-5 py-3 text-sm text-croxane-muted">
              Your Croxane has{" "}
              <Link
                href="/network"
                className="font-medium text-croxane-coral hover:underline"
              >
                {pendingCount}{" "}
                {pendingCount === 1 ? "person" : "people"} for you
              </Link>
              .
            </div>
          ) : null}

          {recentPosts.length === 0 ? (
            <EmptyState
              title="Nothing to recommend yet"
              description="When others post publicly, their posts will show up here."
            >
              <Link
                href="/explore?tab=follow"
                className="mt-4 text-sm text-croxane-coral hover:underline"
              >
                Find people to follow
              </Link>
            </EmptyState>
          ) : (
            recentPosts.map((post) => <PostCard key={post.id} post={post} />)
          )}
        </>
      ) : null}

      {tab === "follow" ? (
        people.length === 0 ? (
          <EmptyState
            title="No suggestions right now"
            description="You’re already following everyone we can suggest — or the network is still quiet."
          />
        ) : (
          <ul>
            {people.map((person) => (
              <li
                key={person.id}
                className="flex items-start gap-3 border-b border-croxane-border px-5 py-4 transition-colors hover:bg-croxane-charcoal/30"
              >
                <Link
                  href={`/profile/${person.username}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-croxane-ink text-sm font-semibold text-croxane-muted"
                >
                  {initials(person.displayName)}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/profile/${person.username}`}
                      className="min-w-0"
                    >
                      <p className="truncate font-semibold text-croxane-white hover:underline">
                        {person.displayName}
                      </p>
                      <p className="truncate text-sm text-croxane-muted">
                        @{person.username}
                      </p>
                    </Link>
                    <FollowButton
                      username={person.username}
                      isFollowing={false}
                    />
                  </div>
                  {person.bio ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-croxane-white">
                      {person.bio}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </>
  );
}
