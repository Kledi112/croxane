"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Bookmark, Heart, MessageCircle, Repeat2 } from "lucide-react";
import type { FeedPost } from "@/lib/feed";
import { toggleLikeAction, toggleRepostAction } from "@/lib/actions/posts";
import { FollowButton } from "@/components/profile/FollowButton";
import { FoundForYouWhy } from "@/components/feed/WhyDisclosure";
import { formatRelativeTime } from "@/lib/relative-time";
import { initials } from "@/lib/initials";

const SAVED_KEY = "croxane:saved-posts";

type PostCardProps = {
  post: FeedPost;
  showLink?: boolean;
  foundForYou?: boolean;
  why?: string | null;
};

function readSaved(id: string) {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const ids = raw ? (JSON.parse(raw) as string[]) : [];
    return ids.includes(id);
  } catch {
    return false;
  }
}

function writeSaved(id: string, saved: boolean) {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const ids = new Set(raw ? (JSON.parse(raw) as string[]) : []);
    if (saved) ids.add(id);
    else ids.delete(id);
    localStorage.setItem(SAVED_KEY, JSON.stringify([...ids]));
  } catch {
    /* ignore */
  }
}

export function PostCard({
  post,
  showLink = true,
  foundForYou = false,
  why,
}: PostCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);
  const [demoLiked, setDemoLiked] = useState(false);
  const [demoReposted, setDemoReposted] = useState(false);
  const [demoFollowed, setDemoFollowed] = useState(false);
  const isCroxane = post.authorType === "croxane";
  const isDemo = Boolean(post.isDemo);
  const profileHref = isDemo ? undefined : `/profile/${post.authorUsername}`;
  const postHref = isDemo ? undefined : `/posts/${post.id}`;

  useEffect(() => {
    setSaved(readSaved(post.id));
  }, [post.id]);

  const liked = isDemo ? demoLiked : post.viewerHasLiked;
  const reposted = isDemo ? demoReposted : post.viewerHasReposted;
  const likeCount = post.likeCount + (isDemo && demoLiked ? 1 : 0);
  const repostCount = post.repostCount + (isDemo && demoReposted ? 1 : 0);

  const displayName = isCroxane
    ? `${post.authorDisplayName}'s Croxane`
    : post.authorDisplayName;
  const handle = isCroxane
    ? (post.croxaneHandle ?? `${post.authorUsername}.croxane`)
    : post.authorUsername;

  const showFollow =
    !isCroxane &&
    !post.viewerIsAuthor &&
    !post.viewerIsFollowing &&
    !demoFollowed;

  function onLike() {
    if (isDemo) {
      setDemoLiked((v) => !v);
      return;
    }
    startTransition(async () => {
      await toggleLikeAction(post.id);
      router.refresh();
    });
  }

  function onRepost() {
    if (isDemo) {
      setDemoReposted((v) => !v);
      return;
    }
    startTransition(async () => {
      await toggleRepostAction(post.id);
      router.refresh();
    });
  }

  function onSave() {
    const next = !saved;
    setSaved(next);
    writeSaved(post.id, next);
  }

  const nameEl = (
    <span className="font-semibold text-croxane-white">
      {displayName}
      {isCroxane ? (
        <span className="ml-1.5 text-[10px] font-medium tracking-wide text-croxane-muted uppercase">
          · AI
        </span>
      ) : null}
    </span>
  );

  return (
    <article
      className={`border-b border-croxane-border px-5 py-4 transition-colors hover:bg-croxane-charcoal/30 ${
        isCroxane ? "bg-croxane-charcoal/15" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {profileHref ? (
          <Link
            href={profileHref}
            className={`relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-croxane-ink text-xs font-semibold text-croxane-muted ${
              isCroxane ? "ring-1 ring-croxane-coral/50" : ""
            }`}
          >
            {post.authorAvatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.authorAvatarUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              initials(post.authorDisplayName)
            )}
          </Link>
        ) : (
          <span
            className={`relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-croxane-ink text-xs font-semibold text-croxane-muted ${
              isCroxane ? "ring-1 ring-croxane-coral/50" : ""
            }`}
          >
            {initials(post.authorDisplayName)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                {profileHref ? (
                  <Link href={profileHref} className="hover:underline">
                    {nameEl}
                  </Link>
                ) : (
                  nameEl
                )}
                <span className="text-xs text-croxane-muted">@{handle}</span>
                <span className="text-xs text-croxane-muted">
                  {formatRelativeTime(post.createdAt)}
                </span>
              </div>
              {isCroxane ? (
                <p className="mt-0.5 text-xs text-croxane-muted">
                  AI representative of {post.authorDisplayName}
                </p>
              ) : null}
            </div>
            {showFollow ? (
              isDemo ? (
                <button
                  type="button"
                  onClick={() => setDemoFollowed(true)}
                  className="shrink-0 rounded-full bg-croxane-coral px-3 py-1 text-xs font-semibold text-croxane-on-coral"
                >
                  Follow
                </button>
              ) : (
                <FollowButton
                  username={post.authorUsername}
                  isFollowing={false}
                  compact
                />
              )
            ) : null}
          </div>

          {showLink && postHref ? (
            <Link href={postHref} className="mt-2 block">
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-croxane-white">
                {post.body}
              </p>
            </Link>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-croxane-white">
              {post.body}
            </p>
          )}

          {foundForYou && !isCroxane ? <FoundForYouWhy reason={why} /> : null}

          <div className="mt-3 flex max-w-md items-center justify-between text-croxane-muted">
            {postHref ? (
              <Link
                href={postHref}
                className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition-colors hover:text-croxane-white"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                {post.replyCount > 0 ? post.replyCount : null}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs">
                <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                {post.replyCount > 0 ? post.replyCount : null}
              </span>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={onRepost}
              className={`inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition-colors hover:text-croxane-white ${
                reposted ? "text-croxane-white" : ""
              }`}
            >
              <Repeat2 className="h-4 w-4" strokeWidth={1.75} />
              {repostCount > 0 ? repostCount : null}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={onLike}
              className={`inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition-colors hover:text-croxane-coral ${
                liked ? "text-croxane-coral" : ""
              }`}
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={1.75}
                fill={liked ? "currentColor" : "none"}
              />
              {likeCount > 0 ? likeCount : null}
            </button>
            <button
              type="button"
              onClick={onSave}
              className={`inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-xs transition-colors hover:text-croxane-white ${
                saved ? "text-croxane-white" : ""
              }`}
              aria-label={saved ? "Saved" : "Save"}
            >
              <Bookmark
                className="h-4 w-4"
                strokeWidth={1.75}
                fill={saved ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
