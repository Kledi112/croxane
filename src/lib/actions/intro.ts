"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import {
  activityEvents,
  croxaneMeetings,
  introMessages,
  introThreads,
  notifications,
} from "@db/schema";
import { getThreadIdForMeeting, getThreadIdForProfilePair, orderedProfilePair } from "@/lib/intro";

export type IntroActionResult =
  | { ok: true; threadId: string }
  | { ok: false; error: string };

function seedBody(summary: string | null, angles: string[] | null) {
  const lines = [
    "Your Croxanes met and recommended you network.",
    summary ? `\n${summary}` : "",
  ];
  if (angles && angles.length > 0) {
    lines.push("\n\nPossible collaboration angles:");
    for (const a of angles.slice(0, 5)) {
      lines.push(`\n• ${a}`);
    }
  }
  lines.push("\n\nSay hello when you’re ready.");
  return lines.join("").slice(0, 2000);
}

export async function openIntroThreadAction(
  meetingId: string,
): Promise<IntroActionResult> {
  const actor = await requireActor();

  const [meeting] = await db
    .select()
    .from(croxaneMeetings)
    .where(eq(croxaneMeetings.id, meetingId))
    .limit(1);

  if (!meeting) {
    return { ok: false, error: "Meeting not found." };
  }
  if (meeting.status !== "completed" || !meeting.mutualInterest) {
    return {
      ok: false,
      error: "Intro threads open only after mutual Croxane interest.",
    };
  }
  if (
    meeting.initiatorProfileId !== actor.profile.id &&
    meeting.targetProfileId !== actor.profile.id
  ) {
    return { ok: false, error: "Not a participant in this meeting." };
  }

  const existingId = await getThreadIdForMeeting(meetingId);
  if (existingId) {
    redirect(`/messages/${existingId}`);
  }

  const [profileAId, profileBId] = orderedProfilePair(
    meeting.initiatorProfileId,
    meeting.targetProfileId,
  );

  // One conversation per people pair — reuse even if from another meeting.
  const pairThreadId = await getThreadIdForProfilePair(profileAId, profileBId);
  if (pairThreadId) {
    redirect(`/messages/${pairThreadId}`);
  }

  const [thread] = await db
    .insert(introThreads)
    .values({
      meetingId: meeting.id,
      profileAId,
      profileBId,
    })
    .onConflictDoNothing()
    .returning();

  let threadId = thread?.id;
  if (!threadId) {
    threadId =
      (await getThreadIdForMeeting(meetingId)) ??
      (await getThreadIdForProfilePair(profileAId, profileBId)) ??
      undefined;
  }
  if (!threadId) {
    return { ok: false, error: "Could not open intro thread." };
  }

  if (thread) {
    await db.insert(introMessages).values({
      threadId,
      senderProfileId: null,
      kind: "system",
      body: seedBody(
        meeting.humanSummary,
        meeting.collaborationAngles ?? null,
      ),
    });

    await db.insert(activityEvents).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      type: "intro_thread_opened",
      payload: { threadId, meetingId },
    });
  }

  revalidatePath("/messages");
  revalidatePath("/network");
  revalidatePath("/activity");
  revalidatePath("/croxane");
  redirect(`/messages/${threadId}`);
}

const sendSchema = z.object({
  threadId: z.string().uuid(),
  body: z.string().trim().min(1).max(2000),
});

export async function sendIntroMessageAction(
  _prev: IntroActionResult | null,
  formData: FormData,
): Promise<IntroActionResult> {
  const actor = await requireActor();
  const parsed = sendSchema.safeParse({
    threadId: formData.get("threadId"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid message",
    };
  }

  const [thread] = await db
    .select()
    .from(introThreads)
    .where(eq(introThreads.id, parsed.data.threadId))
    .limit(1);

  if (
    !thread ||
    (thread.profileAId !== actor.profile.id &&
      thread.profileBId !== actor.profile.id)
  ) {
    return { ok: false, error: "Thread not found." };
  }

  await db.insert(introMessages).values({
    threadId: thread.id,
    senderProfileId: actor.profile.id,
    kind: "human",
    body: parsed.data.body,
  });

  await db
    .update(introThreads)
    .set({ updatedAt: new Date() })
    .where(eq(introThreads.id, thread.id));

  const recipientId =
    thread.profileAId === actor.profile.id
      ? thread.profileBId
      : thread.profileAId;

  await db.insert(notifications).values({
    recipientProfileId: recipientId,
    actorProfileId: actor.profile.id,
    actorType: "human",
    type: "intro_message",
  });

  revalidatePath(`/messages/${thread.id}`);
  revalidatePath("/messages");
  revalidatePath("/activity");
  return { ok: true, threadId: thread.id };
}

/** Form action that redirects into the thread (for MeetingCards). */
export async function openIntroThreadFormAction(
  formData: FormData,
): Promise<void> {
  const meetingId = String(formData.get("meetingId") || "");
  if (!meetingId) {
    throw new Error("Missing meeting");
  }
  const result = await openIntroThreadAction(meetingId);
  if (!result.ok) {
    throw new Error(result.error);
  }
}
