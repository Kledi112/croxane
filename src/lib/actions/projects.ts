"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { projects, profiles } from "@db/schema";
import { requireActor } from "@/lib/session";

const projectSchema = z.object({
  title: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(40).default("project"),
  status: z.string().trim().min(1).max(40).default("building"),
  description: z.string().trim().max(2000).optional(),
  lookingFor: z.string().trim().max(500).optional(),
  privacyLevel: z
    .enum(["PUBLIC_SAFE", "DISCOVERABLE", "PRIVATE", "UNCERTAIN"])
    .default("PUBLIC_SAFE"),
});

export type ProjectActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function createProjectAction(
  _prev: ProjectActionResult | null,
  formData: FormData,
): Promise<ProjectActionResult> {
  const actor = await requireActor();
  const parsed = projectSchema.safeParse({
    title: formData.get("title"),
    type: formData.get("type") || "project",
    status: formData.get("status") || "building",
    description: formData.get("description") || undefined,
    lookingFor: formData.get("lookingFor") || undefined,
    privacyLevel: formData.get("privacyLevel") || "PUBLIC_SAFE",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid" };
  }

  await db.insert(projects).values({
    profileId: actor.profile.id,
    ...parsed.data,
    verifiedAt: new Date(),
  });

  revalidatePath("/croxane");
  revalidatePath("/home");
  revalidatePath(`/${actor.profile.username}`);
  return { ok: true };
}

export async function verifyIdentityAction(): Promise<ProjectActionResult> {
  const actor = await requireActor();
  await db
    .update(profiles)
    .set({ identityVerifiedAt: new Date(), updatedAt: new Date() })
    .where(eq(profiles.id, actor.profile.id));
  revalidatePath("/croxane");
  revalidatePath("/home");
  revalidatePath(`/${actor.profile.username}`);
  return { ok: true };
}

export async function verifyProjectAction(
  projectId: string,
): Promise<ProjectActionResult> {
  const actor = await requireActor();
  const [row] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  if (!row || row.profileId !== actor.profile.id) {
    return { ok: false, error: "Not found" };
  }
  await db
    .update(projects)
    .set({ verifiedAt: new Date(), updatedAt: new Date() })
    .where(eq(projects.id, projectId));
  revalidatePath("/croxane");
  revalidatePath(`/${actor.profile.username}`);
  return { ok: true };
}

export async function updateProfileIdentityAction(
  _prev: ProjectActionResult | null,
  formData: FormData,
): Promise<ProjectActionResult> {
  const actor = await requireActor();
  const headline = String(formData.get("headline") || "").trim().slice(0, 160);
  const findMeFor = String(formData.get("findMeFor") || "").trim().slice(0, 300);
  const location = String(formData.get("location") || "").trim().slice(0, 80);

  await db
    .update(profiles)
    .set({
      headline: headline || null,
      findMeFor: findMeFor || null,
      location: location || null,
      identityVerifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, actor.profile.id));

  revalidatePath("/croxane");
  revalidatePath("/home");
  revalidatePath(`/${actor.profile.username}`);
  return { ok: true };
}
