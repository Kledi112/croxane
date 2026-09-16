"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import { createPostSchema, createReplySchema } from "@/lib/validation";
import {
  posts,
  replies,
  reactions,
  reposts,
  notifications,
  activityEvents,
} from "@db/schema";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function createPostAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireActor();
  const parsed = createPostSchema.safeParse({
    body: formData.get("body"),
    authorType: formData.get("authorType") || "human",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid post",
    };
  }

  const { body, authorType } = parsed.data;

  const [post] = await db
    .insert(posts)
    .values({
      authorProfileId: actor.profile.id,
      authorCroxaneId: authorType === "croxane" ? actor.croxane.id : null,
      authorType,
      body,
      visibility: "public",
    })
    .returning();

  if (!post) {
    return { ok: false, error: "Could not create post" };
  }

  if (authorType === "croxane") {
    await db.insert(activityEvents).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      type: "posted_as_croxane",
      payload: { postId: post.id },
    });
  }

  // Soft-fail embed + optional light discovery (never blocks post create)
  const { embedPost } = await import("@/lib/ai/embeddings");
  const embedded = await embedPost(post.id);
  if (embedded && actor.croxane.status === "active") {
    const { maybeLightDiscoveryAfterPost } = await import(
      "@/lib/ai/discovery"
    );
    await maybeLightDiscoveryAfterPost(actor.profile.id, actor.croxane.id);
  }

  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath(`/profile/${actor.profile.username}`);
  revalidatePath("/croxane");
  revalidatePath("/activity");
  return { ok: true };
}

export async function createReplyAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireActor();
  const parsed = createReplySchema.safeParse({
    postId: formData.get("postId"),
    body: formData.get("body"),
    actorType: formData.get("actorType") || "human",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid reply",
    };
  }

  const { postId, body } = parsed.data;

  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false, error: "Post not found" };
  }

  const actorType = "human" as const;

  const [reply] = await db
    .insert(replies)
    .values({
      postId,
      actorProfileId: actor.profile.id,
      actorCroxaneId: null,
      actorType,
      body,
    })
    .returning();

  if (!reply) {
    return { ok: false, error: "Could not create reply" };
  }

  if (post.authorProfileId !== actor.profile.id) {
    await db.insert(notifications).values({
      recipientProfileId: post.authorProfileId,
      actorProfileId: actor.profile.id,
      actorType,
      type: "reply",
      postId,
      replyId: reply.id,
    });
  }

  revalidatePath("/home");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/activity");
  return { ok: true };
}

export async function toggleLikeAction(postId: string): Promise<ActionResult> {
  const actor = await requireActor();

  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false, error: "Post not found" };
  }

  const [existing] = await db
    .select()
    .from(reactions)
    .where(
      and(
        eq(reactions.postId, postId),
        eq(reactions.actorProfileId, actor.profile.id),
        eq(reactions.actorType, "human"),
        eq(reactions.type, "like"),
      ),
    )
    .limit(1);

  if (existing) {
    await db.delete(reactions).where(eq(reactions.id, existing.id));
  } else {
    await db.insert(reactions).values({
      postId,
      actorProfileId: actor.profile.id,
      actorCroxaneId: null,
      actorType: "human",
      type: "like",
    });

    if (post.authorProfileId !== actor.profile.id) {
      await db.insert(notifications).values({
        recipientProfileId: post.authorProfileId,
        actorProfileId: actor.profile.id,
        actorType: "human",
        type: "like",
        postId,
      });
    }
  }

  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/activity");
  return { ok: true };
}

export async function toggleRepostAction(postId: string): Promise<ActionResult> {
  const actor = await requireActor();

  const [post] = await db
    .select()
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!post) {
    return { ok: false, error: "Post not found" };
  }

  const [existing] = await db
    .select()
    .from(reposts)
    .where(
      and(
        eq(reposts.postId, postId),
        eq(reposts.actorProfileId, actor.profile.id),
        eq(reposts.actorType, "human"),
      ),
    )
    .limit(1);

  if (existing) {
    await db.delete(reposts).where(eq(reposts.id, existing.id));
  } else {
    await db.insert(reposts).values({
      postId,
      actorProfileId: actor.profile.id,
      actorCroxaneId: null,
      actorType: "human",
    });

    if (post.authorProfileId !== actor.profile.id) {
      await db.insert(notifications).values({
        recipientProfileId: post.authorProfileId,
        actorProfileId: actor.profile.id,
        actorType: "human",
        type: "repost",
        postId,
      });
    }
  }

  revalidatePath("/home");
  revalidatePath("/explore");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/activity");
  return { ok: true };
}
