"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { profiles } from "@db/schema";
import { requireActor } from "@/lib/session";

export async function deferOnboardingAction(): Promise<void> {
  const actor = await requireActor();

  if (actor.croxane.status === "active") {
    redirect("/croxane");
  }

  await db
    .update(profiles)
    .set({ onboardingDeferredAt: new Date() })
    .where(eq(profiles.id, actor.profile.id));

  revalidatePath("/home");
  revalidatePath("/welcome");
  revalidatePath("/onboarding");
  redirect("/home");
}
