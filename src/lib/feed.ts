import { and, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import {
  posts,
  profiles,
  croxanes,
  reactions,
  replies,
  reposts,
  connections,
  type AuthorType,
} from "@db/schema";
import type { RecommendationCard } from "@/lib/recommendations";
import type { MeetingCard } from "@/lib/a2a-transcript";
import { getPendingRecommendations } from "@/lib/recommendations";

export type FeedTab = "foryou" | "following" | "croxane";

export type FeedPost = {
  id: string;
  body: string;
  authorType: AuthorType;
  createdAt: Date;
  authorProfileId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
  croxaneHandle: string | null;
  likeCount: number;
  replyCount: number;
  repostCount: number;
  viewerHasLiked: boolean;
  viewerHasReposted: boolean;
  viewerIsFollowing: boolean;
  viewerIsAuthor: boolean;
  isDemo?: boolean;
};

type PostRow = {
  id: string;
  body: string;
  authorType: string;
  createdAt: Date;
  authorProfileId: string;
  authorUsername: string;
  authorDisplayName: string;
  authorAvatarUrl: string | null;
  croxaneHandle: string | null;
};

function postColumns<THandle>(croxaneAlias: { handle: THandle }) {
  return {
    id: posts.id,
    body: posts.body,
    authorType: posts.authorType,
    createdAt: posts.createdAt,
    authorProfileId: posts.authorProfileId,
    authorUsername: profiles.username,
    authorDisplayName: profiles.displayName,
    authorAvatarUrl: profiles.avatarUrl,
    croxaneHandle: croxaneAlias.handle,
  };
}

async function followingIdSet(viewerProfileId: string) {
  const following = await db
    .select({ id: connections.toProfileId })
    .from(connections)
    .where(
      and(
        eq(connections.fromProfileId, viewerProfileId),
        eq(connections.state, "following"),
      ),
    );
  return new Set(following.map((f) => f.id));
}

async function enrichPosts(
  rows: PostRow[],
  viewerProfileId: string,
): Promise<FeedPost[]> {
  if (rows.length === 0) {
    return [];
  }

  const postIds = rows.map((r) => r.id);
  const followed = await followingIdSet(viewerProfileId);

  const [likeRows, replyRows, repostRows, viewerLikes, viewerReposts] =
    await Promise.all([
      db
        .select({
          postId: reactions.postId,
          count: sql<number>`count(*)::int`,
        })
        .from(reactions)
        .where(
          and(inArray(reactions.postId, postIds), eq(reactions.type, "like")),
        )
        .groupBy(reactions.postId),
      db
        .select({
          postId: replies.postId,
          count: sql<number>`count(*)::int`,
        })
        .from(replies)
        .where(
          and(
            inArray(replies.postId, postIds),
            eq(replies.actorType, "human"),
          ),
        )
        .groupBy(replies.postId),
      db
        .select({
          postId: reposts.postId,
          count: sql<number>`count(*)::int`,
        })
        .from(reposts)
        .where(inArray(reposts.postId, postIds))
        .groupBy(reposts.postId),
      db
        .select({ postId: reactions.postId })
        .from(reactions)
        .where(
          and(
            inArray(reactions.postId, postIds),
            eq(reactions.actorProfileId, viewerProfileId),
            eq(reactions.actorType, "human"),
            eq(reactions.type, "like"),
          ),
        ),
      db
        .select({ postId: reposts.postId })
        .from(reposts)
        .where(
          and(
            inArray(reposts.postId, postIds),
            eq(reposts.actorProfileId, viewerProfileId),
            eq(reposts.actorType, "human"),
          ),
        ),
    ]);

  const likeMap = new Map(likeRows.map((r) => [r.postId, Number(r.count)]));
  const replyMap = new Map(replyRows.map((r) => [r.postId, Number(r.count)]));
  const repostMap = new Map(repostRows.map((r) => [r.postId, Number(r.count)]));
  const likedSet = new Set(viewerLikes.map((r) => r.postId));
  const repostedSet = new Set(viewerReposts.map((r) => r.postId));

  return rows.map((row) => ({
    id: row.id,
    body: row.body,
    authorType: row.authorType as AuthorType,
    createdAt: row.createdAt,
    authorProfileId: row.authorProfileId,
    authorUsername: row.authorUsername,
    authorDisplayName: row.authorDisplayName,
    authorAvatarUrl: row.authorAvatarUrl,
    croxaneHandle: row.croxaneHandle,
    likeCount: likeMap.get(row.id) ?? 0,
    replyCount: replyMap.get(row.id) ?? 0,
    repostCount: repostMap.get(row.id) ?? 0,
    viewerHasLiked: likedSet.has(row.id),
    viewerHasReposted: repostedSet.has(row.id),
    viewerIsFollowing: followed.has(row.authorProfileId),
    viewerIsAuthor: row.authorProfileId === viewerProfileId,
  }));
}

export async function getHomeFeed(
  viewerProfileId: string,
  tab: FeedTab = "foryou",
  limit = 50,
): Promise<FeedPost[]> {
  const followingIds = [...(await followingIdSet(viewerProfileId))];
  const croxaneAlias = alias(croxanes, "author_croxane");
  const columns = postColumns(croxaneAlias);

  if (tab === "following") {
    if (followingIds.length === 0) {
      return [];
    }

    const rows = await db
      .select(columns)
      .from(posts)
      .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
      .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
      .where(
        and(
          eq(posts.visibility, "public"),
          eq(posts.authorType, "human"),
          inArray(posts.authorProfileId, followingIds),
        ),
      )
      .orderBy(desc(posts.createdAt))
      .limit(limit);

    return enrichPosts(rows, viewerProfileId);
  }

  if (tab === "croxane") {
    const rows = await db
      .select(columns)
      .from(posts)
      .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
      .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
      .where(
        and(eq(posts.visibility, "public"), eq(posts.authorType, "croxane")),
      )
      .orderBy(desc(posts.createdAt))
      .limit(limit);

    return enrichPosts(rows, viewerProfileId);
  }

  const rows = await db
    .select(columns)
    .from(posts)
    .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
    .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
    .where(and(eq(posts.visibility, "public"), eq(posts.authorType, "human")))
    .orderBy(desc(posts.createdAt))
    .limit(limit);

  return enrichPosts(rows, viewerProfileId);
}

export async function getExplorePosts(
  viewerProfileId: string,
  limit = 50,
): Promise<FeedPost[]> {
  const croxaneAlias = alias(croxanes, "author_croxane");

  const rows = await db
    .select(postColumns(croxaneAlias))
    .from(posts)
    .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
    .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
    .where(
      and(
        eq(posts.visibility, "public"),
        sql`${posts.authorProfileId} <> ${viewerProfileId}`,
      ),
    )
    .orderBy(desc(posts.createdAt))
    .limit(limit);

  return enrichPosts(rows, viewerProfileId);
}

export async function getExploreProfiles(viewerProfileId: string, limit = 20) {
  const followed = await db
    .select({ id: connections.toProfileId })
    .from(connections)
    .where(eq(connections.fromProfileId, viewerProfileId));

  const followedIds = followed.map((f) => f.id);

  const whereClause =
    followedIds.length > 0
      ? and(
          sql`${profiles.id} <> ${viewerProfileId}`,
          notInArray(profiles.id, followedIds),
        )
      : sql`${profiles.id} <> ${viewerProfileId}`;

  return db
    .select({
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      bio: profiles.bio,
    })
    .from(profiles)
    .where(whereClause)
    .orderBy(desc(profiles.createdAt))
    .limit(limit);
}

export async function getProfilePosts(
  profileId: string,
  viewerProfileId: string,
  authorType?: AuthorType,
  limit = 50,
): Promise<FeedPost[]> {
  const croxaneAlias = alias(croxanes, "author_croxane");

  const rows = await db
    .select(postColumns(croxaneAlias))
    .from(posts)
    .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
    .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
    .where(
      and(
        eq(posts.authorProfileId, profileId),
        eq(posts.visibility, "public"),
        authorType ? eq(posts.authorType, authorType) : undefined,
      ),
    )
    .orderBy(desc(posts.createdAt))
    .limit(limit);

  return enrichPosts(rows, viewerProfileId);
}

export async function getPostById(
  postId: string,
  viewerProfileId: string,
): Promise<FeedPost | null> {
  const croxaneAlias = alias(croxanes, "author_croxane");

  const rows = await db
    .select(postColumns(croxaneAlias))
    .from(posts)
    .innerJoin(profiles, eq(posts.authorProfileId, profiles.id))
    .leftJoin(croxaneAlias, eq(posts.authorCroxaneId, croxaneAlias.id))
    .where(eq(posts.id, postId))
    .limit(1);

  const enriched = await enrichPosts(rows, viewerProfileId);
  return enriched[0] ?? null;
}

export async function getRepliesForPost(
  postId: string,
  opts?: { humanOnly?: boolean },
) {
  const actorCroxane = alias(croxanes, "reply_croxane");

  return db
    .select({
      id: replies.id,
      body: replies.body,
      actorType: replies.actorType,
      createdAt: replies.createdAt,
      actorUsername: profiles.username,
      actorDisplayName: profiles.displayName,
      croxaneHandle: actorCroxane.handle,
    })
    .from(replies)
    .innerJoin(profiles, eq(replies.actorProfileId, profiles.id))
    .leftJoin(actorCroxane, eq(replies.actorCroxaneId, actorCroxane.id))
    .where(
      and(
        eq(replies.postId, postId),
        opts?.humanOnly ? eq(replies.actorType, "human") : undefined,
      ),
    )
    .orderBy(desc(replies.createdAt));
}

export type FeedItem =
  | {
      kind: "post";
      id: string;
      createdAt: Date;
      post: FeedPost;
      broughtByCroxane?: boolean;
      why?: string;
      whyNow?: string | null;
    }
  | {
      kind: "introduction";
      id: string;
      createdAt: Date;
      rec: RecommendationCard;
    }
  | {
      kind: "croxanes_met";
      id: string;
      createdAt: Date;
      meeting: MeetingCard;
    }
  | {
      kind: "discovery_teaser";
      id: string;
      createdAt: Date;
      pendingCount: number;
      lastAt: Date;
    };

/**
 * Home stream: posts only.
 * For You = human posts, with a subtle Croxane-surfaced mark when a recommendation exists.
 * Following = human posts from people you follow.
 * Croxane = Croxane-authored posts.
 */
export async function getSocialHomeFeed(
  viewerProfileId: string,
  tab: FeedTab = "foryou",
  limit = 50,
): Promise<FeedItem[]> {
  const postsFeed = await getHomeFeed(viewerProfileId, tab, limit);

  if (tab !== "foryou") {
    return postsFeed.map((post) => ({
      kind: "post" as const,
      id: `post-${post.id}`,
      createdAt: post.createdAt,
      post,
    }));
  }

  const pendingRecs = await getPendingRecommendations(viewerProfileId, 8);
  const whyByPostId = new Map<string, string>();
  const whyByAuthorId = new Map<string, string>();

  for (const rec of pendingRecs) {
    const reason =
      rec.whyNow?.trim() ||
      rec.headline?.trim() ||
      rec.reason.trim() ||
      "Relevant to something you're exploring right now.";
    if (rec.postId) whyByPostId.set(rec.postId, reason);
    whyByAuthorId.set(rec.targetProfileId, reason);
  }

  const seen = new Set(postsFeed.map((p) => p.id));
  const items: FeedItem[] = postsFeed.map((post) => {
    const why =
      whyByPostId.get(post.id) ??
      (!post.viewerIsFollowing && !post.viewerIsAuthor
        ? whyByAuthorId.get(post.authorProfileId)
        : undefined);
    const broughtByCroxane = Boolean(why) && !post.viewerIsFollowing && !post.viewerIsAuthor;
    return {
      kind: "post" as const,
      id: `post-${post.id}`,
      createdAt: post.createdAt,
      post,
      broughtByCroxane: broughtByCroxane || undefined,
      why: broughtByCroxane ? why : undefined,
    };
  });

  for (const rec of pendingRecs) {
    if (!rec.postId || seen.has(rec.postId)) continue;
    const post = await getPostById(rec.postId, viewerProfileId);
    if (!post || post.authorType !== "human") continue;
    seen.add(post.id);
    const why =
      rec.whyNow?.trim() ||
      rec.headline?.trim() ||
      rec.reason.trim() ||
      "Relevant to something you're exploring right now.";
    items.push({
      kind: "post",
      id: `brought-${rec.id}`,
      createdAt: rec.createdAt,
      post,
      broughtByCroxane: !post.viewerIsFollowing,
      why: post.viewerIsFollowing ? undefined : why,
    });
  }

  return items
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}
