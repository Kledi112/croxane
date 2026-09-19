import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { profiles, projects, type Project } from "@db/schema";

export const projectPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    status: z.string().trim().min(1).max(40).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    lookingFor: z.string().trim().max(500).nullable().optional(),
    privacyLevel: z
      .enum(["PUBLIC_SAFE", "DISCOVERABLE", "PRIVATE", "UNCERTAIN"])
      .optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one field to update is required",
  });

export type ProjectPatch = z.infer<typeof projectPatchSchema>;

export const projectCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  type: z.string().trim().min(1).max(40).default("project"),
  status: z.string().trim().min(1).max(40).default("building"),
  description: z.string().trim().max(2000).nullable().optional(),
  lookingFor: z.string().trim().max(500).nullable().optional(),
  privacyLevel: z
    .enum(["PUBLIC_SAFE", "DISCOVERABLE", "PRIVATE", "UNCERTAIN"])
    .default("PUBLIC_SAFE"),
});

export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;

export const profilePatchSchema = z
  .object({
    headline: z.string().trim().max(160).nullable().optional(),
    findMeFor: z.string().trim().max(300).nullable().optional(),
    location: z.string().trim().max(80).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one profile field is required",
  });

export type ProfilePatch = z.infer<typeof profilePatchSchema>;

export type UpdateProjectResult =
  | { ok: true; project: Project }
  | { ok: false; error: string };

export async function updateProjectForOwner(
  profileId: string,
  projectId: string,
  patch: ProjectPatch,
): Promise<UpdateProjectResult> {
  const parsed = projectPatchSchema.safeParse(patch);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid patch",
    };
  }

  const [row] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!row || row.profileId !== profileId) {
    return { ok: false, error: "Project not found" };
  }

  const [updated] = await db
    .update(projects)
    .set({
      ...parsed.data,
      verifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))
    .returning();

  if (!updated) {
    return { ok: false, error: "Update failed" };
  }

  return { ok: true, project: updated };
}

export async function createProjectForOwner(
  profileId: string,
  input: ProjectCreateInput,
): Promise<UpdateProjectResult> {
  const parsed = projectCreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid project",
    };
  }

  const [created] = await db
    .insert(projects)
    .values({
      profileId,
      title: parsed.data.title,
      type: parsed.data.type,
      status: parsed.data.status,
      description: parsed.data.description ?? null,
      lookingFor: parsed.data.lookingFor ?? null,
      privacyLevel: parsed.data.privacyLevel,
      verifiedAt: new Date(),
    })
    .returning();

  if (!created) {
    return { ok: false, error: "Create failed" };
  }

  return { ok: true, project: created };
}

export async function updateProfileIdentityForOwner(
  profileId: string,
  patch: ProfilePatch,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = profilePatchSchema.safeParse(patch);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile patch",
    };
  }

  await db
    .update(profiles)
    .set({
      ...parsed.data,
      identityVerifiedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, profileId));

  return { ok: true };
}
