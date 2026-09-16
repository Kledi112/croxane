"use server";

import { desc, eq, or, asc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import {
  activityEvents,
  croxaneChatMessages,
  croxaneMeetings,
  personas,
  personaItems,
  recommendations,
} from "@db/schema";
import {
  AIError,
  assertBudget,
  getAI,
  recordUsage,
} from "@/lib/ai";
import {
  CREDIT_COSTS,
  InsufficientTokensError,
  refundTokens,
  spendTokens,
} from "@/lib/credits";

export type AskResult =
  | { ok: true; reply: string }
  | { ok: false; error: string };

const askSchema = z.object({
  message: z.string().trim().min(1).max(1500),
});

function packAllItems(
  items: Array<{ category: string; content: string; privacyLevel: string }>,
) {
  return items
    .slice(0, 40)
    .map(
      (i) =>
        `- [${i.category}|${i.privacyLevel}] ${i.content.slice(0, 300)}`,
    )
    .join("\n")
    .slice(0, 5000);
}

export async function askCroxaneAction(
  _prev: AskResult | null,
  formData: FormData,
): Promise<AskResult> {
  const actor = await requireActor();

  if (actor.croxane.status !== "active") {
    return { ok: false, error: "Activate your Croxane first." };
  }

  const parsed = askSchema.safeParse({ message: formData.get("message") });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid message",
    };
  }

  try {
    await spendTokens(actor.profile.id, CREDIT_COSTS.ask, "ask");
  } catch (error) {
    if (error instanceof InsufficientTokensError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }

  try {
    await assertBudget(actor.profile.id, "ask");

    const [persona] = await db
      .select()
      .from(personas)
      .where(eq(personas.croxaneId, actor.croxane.id))
      .limit(1);

    const items = persona
      ? await db
          .select()
          .from(personaItems)
          .where(eq(personaItems.personaId, persona.id))
      : [];

    const meetings = await db
      .select({
        humanSummary: croxaneMeetings.humanSummary,
        mutualInterest: croxaneMeetings.mutualInterest,
        status: croxaneMeetings.status,
      })
      .from(croxaneMeetings)
      .where(
        or(
          eq(croxaneMeetings.initiatorProfileId, actor.profile.id),
          eq(croxaneMeetings.targetProfileId, actor.profile.id),
        ),
      )
      .orderBy(desc(croxaneMeetings.createdAt))
      .limit(5);

    const pendingRecs = await db
      .select({ status: recommendations.status })
      .from(recommendations)
      .where(eq(recommendations.forProfileId, actor.profile.id));
    const pendingCount = pendingRecs.filter((r) => r.status === "pending").length;

    const history = await db
      .select()
      .from(croxaneChatMessages)
      .where(eq(croxaneChatMessages.profileId, actor.profile.id))
      .orderBy(desc(croxaneChatMessages.createdAt))
      .limit(8);

    const historyChrono = [...history].reverse();

    const meetingBlurb = meetings
      .map(
        (m) =>
          `- (${m.status}${m.mutualInterest ? ", mutual" : ""}) ${m.humanSummary || "(no summary)"}`,
      )
      .join("\n")
      .slice(0, 1500);

    const historyBlurb = historyChrono
      .map((m) => `${m.role}: ${m.content.slice(0, 400)}`)
      .join("\n")
      .slice(0, 2000);

    const prompt = `You are the owner's Croxane — their AI representative on Croxane. Speak as the Croxane, never pretend to be the human. Be concise, specific, and honest. Do not invent facts. Do not disclose other people's PRIVATE persona data (you only know public meeting summaries about others).

OWNER: ${actor.profile.displayName} (@${actor.profile.username})

PERSONA (owner-only context; may include PRIVATE — use carefully, never leak to others):
${packAllItems(items) || "(no persona items)"}

RECENT CROXANE MEETINGS:
${meetingBlurb || "(none)"}

PENDING RECOMMENDATIONS: ${pendingCount}

RECENT CHAT:
${historyBlurb || "(none)"}

OWNER MESSAGE:
"""${parsed.data.message}"""

Reply as plain text (not JSON), 2–8 short sentences. If suggesting people to meet, ground it in meetings/recommendations above.`;

    const ai = getAI();
    const completion = await ai.completeJson(
      `${prompt}

Return JSON only: {"reply":"your answer as Croxane"}`,
    );
    await recordUsage({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      taskType: "ask",
      model: completion.model,
      inputTokens: completion.inputTokens,
      outputTokens: completion.outputTokens,
    });

    let reply = "";
    try {
      const parsedReply = JSON.parse(completion.text) as { reply?: string };
      reply = (parsedReply.reply || "").trim();
    } catch {
      const match = completion.text.match(/\{[\s\S]*\}/);
      if (match) {
        const parsedReply = JSON.parse(match[0]) as { reply?: string };
        reply = (parsedReply.reply || "").trim();
      }
    }
    if (!reply) {
      reply = completion.text.trim().slice(0, 1500);
    }
    reply = reply.slice(0, 2000);

    await db.insert(croxaneChatMessages).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      role: "user",
      content: parsed.data.message,
    });
    await db.insert(croxaneChatMessages).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      role: "assistant",
      content: reply,
    });

    await db.insert(activityEvents).values({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      type: "asked_croxane",
      payload: { preview: parsed.data.message.slice(0, 120) },
    });

    revalidatePath("/croxane");
    revalidatePath("/croxane/ask");
    revalidatePath("/activity");
    revalidatePath("/credits");
    return { ok: true, reply };
  } catch (error) {
    await refundTokens(actor.profile.id, CREDIT_COSTS.ask, {
      forReason: "ask",
    });
    if (error instanceof AIError) {
      return { ok: false, error: error.message };
    }
    console.error("[askCroxane]", error);
    return { ok: false, error: "Ask my Croxane failed unexpectedly." };
  }
}

export async function getAskHistory(profileId: string, limit = 40) {
  return db
    .select()
    .from(croxaneChatMessages)
    .where(eq(croxaneChatMessages.profileId, profileId))
    .orderBy(asc(croxaneChatMessages.createdAt), asc(croxaneChatMessages.id))
    .limit(limit);
}
