"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import { notifications, profiles } from "@db/schema";
import { bioSchema } from "@/lib/validation";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function markNotificationReadAction(
  notificationId: string,
): Promise<ActionResult> {
  const actor = await requireActor();

  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.recipientProfileId, actor.profile.id),
      ),
    );

  revalidatePath("/activity");
  revalidatePath("/home");
  return { ok: true };
}

export async function markAllNotificationsReadAction(
  _formData?: FormData,
): Promise<void> {
  const actor = await requireActor();

  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.recipientProfileId, actor.profile.id),
        isNull(notifications.readAt),
      ),
    );

  revalidatePath("/activity");
  revalidatePath("/home");
}

export async function updateBioAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const actor = await requireActor();
  const parsed = bioSchema.safeParse(formData.get("bio") ?? "");

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid bio",
    };
  }

  await db
    .update(profiles)
    .set({ bio: parsed.data || null })
    .where(eq(profiles.id, actor.profile.id));

  revalidatePath(`/profile/${actor.profile.username}`);
  return { ok: true };
}
