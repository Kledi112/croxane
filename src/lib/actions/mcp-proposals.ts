"use server";

import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  croxanes,
  mcpProposals,
  personaItems,
  personas,
  profiles,
  projects,
  type McpCroxaneUpdateOp,
  type McpCroxaneUpdatePayload,
  type McpPassportImportPayload,
  type McpProfileUpdatePayload,
  type McpProjectArchivePayload,
  type McpProjectCreatePayload,
  type McpProjectUpdatePayload,
  type McpProposalPayload,
} from "@db/schema";
import { requireActor } from "@/lib/session";
import { applyPassportImport } from "@/lib/persona/apply-passport";
import { parsePassportPaste } from "@/lib/persona/parse";
import {
  privacyLevelSchema,
  personaCategorySchema,
  personaStatusSchema,
} from "@/lib/persona/schema";
import {
  createProjectForOwner,
  profilePatchSchema,
  projectCreateSchema,
  projectPatchSchema,
  updateProfileIdentityForOwner,
  updateProjectForOwner,
  type ProjectPatch,
  type ProfilePatch,
} from "@/lib/projects/update";

export type McpProposalActionResult =
  | { ok: true }
  | { ok: false; error: string };

export type ProposeOk = {
  ok: true;
  proposalId: string;
  preview?: unknown;
};

export type ProposeResult = ProposeOk | { ok: false; error: string };

export async function listPendingMcpProposals(profileId: string) {
  return db
    .select()
    .from(mcpProposals)
    .where(
      and(
        eq(mcpProposals.profileId, profileId),
        eq(mcpProposals.status, "pending"),
      ),
    )
    .orderBy(desc(mcpProposals.createdAt));
}

async function insertProposal(
  profileId: string,
  kind: string,
  payload: McpProposalPayload,
): Promise<ProposeResult> {
  const [row] = await db
    .insert(mcpProposals)
    .values({
      profileId,
      kind,
      status: "pending",
      payload,
    })
    .returning({ id: mcpProposals.id });

  if (!row) {
    return { ok: false, error: "Failed to create proposal" };
  }
  return { ok: true, proposalId: row.id };
}

export async function createProjectUpdateProposal(input: {
  profileId: string;
  projectId: string;
  patch: ProjectPatch;
  note?: string;
}): Promise<
  ProposeResult & {
    preview?: { before: Record<string, unknown>; after: Record<string, unknown> };
  }
> {
  const parsed = projectPatchSchema.safeParse(input.patch);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid patch",
    };
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project || project.profileId !== input.profileId) {
    return { ok: false, error: "Project not found for this owner" };
  }

  const before = {
    title: project.title,
    status: project.status,
    description: project.description,
    lookingFor: project.lookingFor,
    privacyLevel: project.privacyLevel,
    type: project.type,
  };

  const after = { ...before, ...parsed.data };
  const payload: McpProjectUpdatePayload = {
    projectId: project.id,
    patch: parsed.data,
    before,
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "project_update",
    payload,
  );
  if (!created.ok) return created;
  return { ...created, preview: { before, after } };
}

export async function createProjectCreateProposal(input: {
  profileId: string;
  project: z.input<typeof projectCreateSchema>;
  note?: string;
}): Promise<ProposeResult> {
  const parsed = projectCreateSchema.safeParse(input.project);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid project",
    };
  }

  const payload: McpProjectCreatePayload = {
    project: {
      title: parsed.data.title,
      type: parsed.data.type,
      status: parsed.data.status,
      description: parsed.data.description ?? null,
      lookingFor: parsed.data.lookingFor ?? null,
      privacyLevel: parsed.data.privacyLevel,
    },
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "project_create",
    payload,
  );
  if (!created.ok) return created;
  return { ...created, preview: payload.project };
}

export async function createProjectArchiveProposal(input: {
  profileId: string;
  projectId: string;
  note?: string;
}): Promise<ProposeResult> {
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project || project.profileId !== input.profileId) {
    return { ok: false, error: "Project not found for this owner" };
  }

  const payload: McpProjectArchivePayload = {
    projectId: project.id,
    before: { title: project.title, status: project.status },
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "project_archive",
    payload,
  );
  if (!created.ok) return created;
  return {
    ...created,
    preview: { before: payload.before, after: { status: "archived" } },
  };
}

export async function createProfileUpdateProposal(input: {
  profileId: string;
  patch: ProfilePatch;
  note?: string;
}): Promise<ProposeResult> {
  const parsed = profilePatchSchema.safeParse(input.patch);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid profile patch",
    };
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, input.profileId))
    .limit(1);

  if (!profile) {
    return { ok: false, error: "Profile not found" };
  }

  const before = {
    headline: profile.headline,
    findMeFor: profile.findMeFor,
    location: profile.location,
  };

  const payload: McpProfileUpdatePayload = {
    patch: parsed.data,
    before,
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "profile_update",
    payload,
  );
  if (!created.ok) return created;
  return {
    ...created,
    preview: { before, after: { ...before, ...parsed.data } },
  };
}

export async function createPassportImportProposal(input: {
  profileId: string;
  passportRaw: string;
  sourceAi?: string;
  note?: string;
}): Promise<ProposeResult> {
  const parsed = parsePassportPaste(input.passportRaw);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const payload: McpPassportImportPayload = {
    passportRaw: input.passportRaw,
    sourceAi: input.sourceAi,
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "passport_import",
    payload,
  );
  if (!created.ok) return created;
  return {
    ...created,
    preview: {
      itemCount: parsed.passport.items.length,
      sourceAi: input.sourceAi || parsed.passport.source_ai || "Other",
      version: parsed.passport.version,
    },
  };
}

const croxaneOpSchema: z.ZodType<McpCroxaneUpdateOp> = z.discriminatedUnion(
  "op",
  [
    z.object({
      op: z.literal("profile"),
      patch: profilePatchSchema,
    }),
    z.object({
      op: z.literal("project_create"),
      project: projectCreateSchema,
    }),
    z.object({
      op: z.literal("project_update"),
      projectId: z.string().uuid(),
      patch: projectPatchSchema,
    }),
    z.object({
      op: z.literal("project_archive"),
      projectId: z.string().uuid(),
    }),
    z.object({
      op: z.literal("persona_item_create"),
      item: z.object({
        category: personaCategorySchema,
        content: z.string().trim().min(1).max(2000),
        status: personaStatusSchema.optional(),
        importance: z.number().int().min(1).max(5).optional(),
        confidence: z.number().int().min(1).max(5).optional(),
        privacyLevel: privacyLevelSchema.optional(),
        socialRelevance: z.number().int().min(1).max(5).optional(),
      }),
    }),
    z.object({
      op: z.literal("persona_item_update"),
      itemId: z.string().uuid(),
      patch: z
        .object({
          content: z.string().trim().min(1).max(2000).optional(),
          status: personaStatusSchema.optional(),
          importance: z.number().int().min(1).max(5).optional(),
          confidence: z.number().int().min(1).max(5).optional(),
          privacyLevel: privacyLevelSchema.optional(),
          socialRelevance: z.number().int().min(1).max(5).optional(),
          category: personaCategorySchema.optional(),
        })
        .refine((v) => Object.keys(v).length > 0, {
          message: "At least one persona field required",
        }),
    }),
    z.object({
      op: z.literal("persona_item_delete"),
      itemId: z.string().uuid(),
    }),
  ],
);

export async function createCroxaneUpdateProposal(input: {
  profileId: string;
  summary?: string;
  ops: McpCroxaneUpdateOp[];
  note?: string;
}): Promise<ProposeResult> {
  if (!input.ops.length) {
    return { ok: false, error: "At least one op is required" };
  }

  const ops: McpCroxaneUpdateOp[] = [];
  for (const raw of input.ops) {
    const parsed = croxaneOpSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid op",
      };
    }
    ops.push(parsed.data);
  }

  // Ownership pre-check for project/item ops
  for (const op of ops) {
    if (op.op === "project_update" || op.op === "project_archive") {
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, op.projectId))
        .limit(1);
      if (!project || project.profileId !== input.profileId) {
        return { ok: false, error: "Project not found for this owner" };
      }
    }
    if (op.op === "persona_item_update" || op.op === "persona_item_delete") {
      const owned = await personaItemOwnedByProfile(
        input.profileId,
        op.itemId,
      );
      if (!owned) {
        return { ok: false, error: "Persona item not found for this owner" };
      }
    }
  }

  const payload: McpCroxaneUpdatePayload = {
    summary: input.summary,
    ops,
    note: input.note,
  };

  const created = await insertProposal(
    input.profileId,
    "croxane_update",
    payload,
  );
  if (!created.ok) return created;
  return {
    ...created,
    preview: { summary: input.summary, opCount: ops.length, ops },
  };
}

async function personaItemOwnedByProfile(
  profileId: string,
  itemId: string,
): Promise<boolean> {
  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);
  if (!croxane) return false;
  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, croxane.id))
    .limit(1);
  if (!persona) return false;
  const [item] = await db
    .select()
    .from(personaItems)
    .where(eq(personaItems.id, itemId))
    .limit(1);
  return Boolean(item && item.personaId === persona.id);
}

async function getPersonaIdForProfile(
  profileId: string,
): Promise<string | null> {
  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profileId))
    .limit(1);
  if (!croxane) return null;
  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, croxane.id))
    .limit(1);
  return persona?.id ?? null;
}

async function applyCroxaneOps(
  profileId: string,
  ops: McpCroxaneUpdateOp[],
): Promise<McpProposalActionResult> {
  let personaId = await getPersonaIdForProfile(profileId);
  let needsEmbed = false;

  for (const op of ops) {
    if (op.op === "profile") {
      const r = await updateProfileIdentityForOwner(profileId, op.patch);
      if (!r.ok) return r;
    } else if (op.op === "project_create") {
      const r = await createProjectForOwner(profileId, {
        title: op.project.title,
        type: op.project.type ?? "project",
        status: op.project.status ?? "building",
        description: op.project.description ?? null,
        lookingFor: op.project.lookingFor ?? null,
        privacyLevel: op.project.privacyLevel ?? "PUBLIC_SAFE",
      });
      if (!r.ok) return r;
    } else if (op.op === "project_update") {
      const r = await updateProjectForOwner(
        profileId,
        op.projectId,
        op.patch,
      );
      if (!r.ok) return r;
    } else if (op.op === "project_archive") {
      const r = await updateProjectForOwner(profileId, op.projectId, {
        status: "archived",
      });
      if (!r.ok) return r;
    } else if (op.op === "persona_item_create") {
      if (!personaId) {
        return { ok: false, error: "No persona — import a passport first" };
      }
      await db.insert(personaItems).values({
        personaId,
        category: op.item.category,
        content: op.item.content,
        status: op.item.status ?? "CURRENT",
        importance: op.item.importance ?? 3,
        confidence: op.item.confidence ?? 3,
        privacyLevel: op.item.privacyLevel ?? "UNCERTAIN",
        socialRelevance: op.item.socialRelevance ?? 3,
        sortOrder: 0,
      });
      needsEmbed = true;
    } else if (op.op === "persona_item_update") {
      if (!personaId) {
        return { ok: false, error: "No persona found" };
      }
      const owned = await personaItemOwnedByProfile(profileId, op.itemId);
      if (!owned) {
        return { ok: false, error: "Persona item not found" };
      }
      await db
        .update(personaItems)
        .set({ ...op.patch, updatedAt: new Date() })
        .where(eq(personaItems.id, op.itemId));
      needsEmbed = true;
    } else if (op.op === "persona_item_delete") {
      if (!personaId) {
        return { ok: false, error: "No persona found" };
      }
      const owned = await personaItemOwnedByProfile(profileId, op.itemId);
      if (!owned) {
        return { ok: false, error: "Persona item not found" };
      }
      await db.delete(personaItems).where(eq(personaItems.id, op.itemId));
      needsEmbed = true;
    }
  }

  if (needsEmbed && personaId) {
    const { embedPersona } = await import("@/lib/ai/embeddings");
    await embedPersona(personaId);
  }

  return { ok: true };
}

async function revalidateOwner(profileId: string) {
  const [owner] = await db
    .select({ username: profiles.username })
    .from(profiles)
    .where(eq(profiles.id, profileId))
    .limit(1);

  revalidatePath("/croxane");
  revalidatePath("/home");
  if (owner?.username) revalidatePath(`/${owner.username}`);
}

export async function acceptMcpProposalAction(
  proposalId: string,
): Promise<McpProposalActionResult> {
  const actor = await requireActor();
  const [proposal] = await db
    .select()
    .from(mcpProposals)
    .where(eq(mcpProposals.id, proposalId))
    .limit(1);

  if (!proposal || proposal.profileId !== actor.profile.id) {
    return { ok: false, error: "Proposal not found" };
  }
  if (proposal.status !== "pending") {
    return { ok: false, error: "Proposal already resolved" };
  }

  const profileId = actor.profile.id;
  const payload = proposal.payload;
  let result: McpProposalActionResult = { ok: true };

  if (proposal.kind === "project_update") {
    const p = payload as McpProjectUpdatePayload;
    result = await updateProjectForOwner(profileId, p.projectId, p.patch);
  } else if (proposal.kind === "project_archive") {
    const p = payload as McpProjectArchivePayload;
    result = await updateProjectForOwner(profileId, p.projectId, {
      status: "archived",
    });
  } else if (proposal.kind === "project_create") {
    const p = payload as McpProjectCreatePayload;
    result = await createProjectForOwner(profileId, {
      title: p.project.title,
      type: p.project.type ?? "project",
      status: p.project.status ?? "building",
      description: p.project.description ?? null,
      lookingFor: p.project.lookingFor ?? null,
      privacyLevel: p.project.privacyLevel ?? "PUBLIC_SAFE",
    });
  } else if (proposal.kind === "profile_update") {
    const p = payload as McpProfileUpdatePayload;
    result = await updateProfileIdentityForOwner(profileId, p.patch);
  } else if (proposal.kind === "passport_import") {
    const p = payload as McpPassportImportPayload;
    const applied = await applyPassportImport({
      profileId,
      passportRaw: p.passportRaw,
      sourceAi: p.sourceAi,
    });
    result = applied.ok ? { ok: true } : applied;
  } else if (proposal.kind === "croxane_update") {
    const p = payload as McpCroxaneUpdatePayload;
    result = await applyCroxaneOps(profileId, p.ops);
  } else {
    return { ok: false, error: "Unsupported proposal kind" };
  }

  if (!result.ok) return result;

  await db
    .update(mcpProposals)
    .set({ status: "accepted", resolvedAt: new Date() })
    .where(eq(mcpProposals.id, proposalId));

  await revalidateOwner(profileId);
  return { ok: true };
}

export async function rejectMcpProposalAction(
  proposalId: string,
): Promise<McpProposalActionResult> {
  const actor = await requireActor();
  const [proposal] = await db
    .select()
    .from(mcpProposals)
    .where(eq(mcpProposals.id, proposalId))
    .limit(1);

  if (!proposal || proposal.profileId !== actor.profile.id) {
    return { ok: false, error: "Proposal not found" };
  }
  if (proposal.status !== "pending") {
    return { ok: false, error: "Proposal already resolved" };
  }

  await db
    .update(mcpProposals)
    .set({ status: "rejected", resolvedAt: new Date() })
    .where(eq(mcpProposals.id, proposalId));

  revalidatePath("/croxane");
  return { ok: true };
}
