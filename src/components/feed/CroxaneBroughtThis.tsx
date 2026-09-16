import Link from "next/link";
import { PostCard } from "@/components/feed/PostCard";
import { WhyDisclosure } from "@/components/feed/WhyDisclosure";
import type { FeedPost } from "@/lib/feed";
import { FEED_LABELS } from "@/lib/social-language";

type CroxaneBroughtThisProps = {
  post: FeedPost;
  why?: string;
  whyNow?: string | null;
};

export function CroxaneBroughtThis({
  post,
  why,
  whyNow,
}: CroxaneBroughtThisProps) {
  return (
    <div className="border-b border-croxane-border">
      <div className="flex items-center gap-2 px-5 pt-4">
        <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
        <p className="text-xs tracking-[0.12em] text-croxane-coral uppercase">
          {FEED_LABELS.broughtThis}
        </p>
      </div>
      {(why || whyNow) && (
        <div className="px-5">
          <WhyDisclosure why={why} whyNow={whyNow} />
        </div>
      )}
      <div className="-mt-px [&_article]:border-b-0">
        <PostCard post={post} />
      </div>
      <div className="px-5 pb-3">
        <Link
          href={`/posts/${post.id}`}
          className="text-xs text-croxane-muted hover:text-croxane-coral"
        >
          Open post
        </Link>
      </div>
    </div>
  );
}
