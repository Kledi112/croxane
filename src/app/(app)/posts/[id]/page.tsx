import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostCard } from "@/components/feed/PostCard";
import { ReplyComposer } from "@/components/feed/ReplyComposer";
import { requireActor } from "@/lib/session";
import { getPostById, getRepliesForPost } from "@/lib/feed";

type PostPageProps = {
  params: Promise<{ id: string }>;
};

export default async function PostPage({ params }: PostPageProps) {
  const actor = await requireActor();
  const { id } = await params;
  const post = await getPostById(id, actor.profile.id);

  if (!post) {
    notFound();
  }

  const replyRows = await getRepliesForPost(id, {
    humanOnly: post.authorType === "human",
  });

  return (
    <>
      <PageHeader title="Post" />
      <PostCard post={post} showLink={false} />
      <ReplyComposer postId={post.id} />
      <div>
        <h2 className="border-b border-croxane-border px-5 py-3 text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Replies
        </h2>
        {replyRows.length === 0 ? (
          <p className="px-5 py-8 text-sm text-croxane-muted">
            No replies yet.
          </p>
        ) : (
          replyRows.map((reply) => {
            const isCroxane = reply.actorType === "croxane";
            return (
              <article
                key={reply.id}
                className="border-b border-croxane-border px-5 py-4"
              >
                <div className="flex items-start gap-2">
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                      isCroxane ? "bg-croxane-coral" : "bg-croxane-muted"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-semibold text-croxane-white">
                      {isCroxane
                        ? `${reply.actorDisplayName}'s Croxane`
                        : reply.actorDisplayName}
                    </p>
                    <p className="text-xs text-croxane-muted">
                      @
                      {isCroxane
                        ? (reply.croxaneHandle ??
                          `${reply.actorUsername}.croxane`)
                        : reply.actorUsername}
                    </p>
                    {isCroxane ? (
                      <p className="mt-0.5 text-xs text-croxane-muted">
                        AI representative of {reply.actorDisplayName}
                      </p>
                    ) : null}
                    <p className="mt-2 whitespace-pre-wrap text-sm text-croxane-white">
                      {reply.body}
                    </p>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </>
  );
}
