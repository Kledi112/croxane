"use server";

import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireActor } from "@/lib/session";
import { personas, projects } from "@db/schema";
import { AIError, assertBudget, recordUsage } from "@/lib/ai";
import {
  generatePortraitImage,
  generateVisualIdentitySpec,
  type PortraitSpecInput,
} from "@/lib/ai/portrait";
import { getPersonaItems } from "@/lib/persona/queries";
import {
  buildMatchPersonaPack,
  personaPackToEmbedText,
} from "@/lib/ai/personaPack";

export type PortraitActionResult =
  | { ok: true; url: string; spec?: PortraitSpecInput }
  | { ok: false; error: string };

function asSpec(raw: unknown): PortraitSpecInput {
  const spec = (raw || {}) as PortraitSpecInput;
  return {
    title: spec.title,
    summary: spec.summary,
    motifs: spec.motifs,
    mood: spec.mood,
    palette: spec.palette,
    form_language: spec.form_language,
    texture: spec.texture,
    motif: spec.motif,
  };
}

function hasRenderableSpec(spec: PortraitSpecInput) {
  return Boolean(
    spec.title ||
      spec.summary ||
      spec.mood ||
      spec.form_language ||
      spec.motif ||
      (spec.motifs && spec.motifs.length > 0),
  );
}

function hasRichVisualSpec(spec: PortraitSpecInput) {
  return Boolean(
    spec.palette?.length ||
      spec.form_language ||
      spec.texture ||
      spec.motif,
  );
}

async function buildPersonaContext(input: {
  profile: {
    displayName: string;
    headline: string | null;
    findMeFor: string | null;
    bio: string | null;
  };
  personaId: string;
  profileId: string;
}) {
  const items = await getPersonaItems(input.personaId);
  const pack = buildMatchPersonaPack(items, 32);
  const packText = personaPackToEmbedText(pack);
  const projectRows = await db
    .select({
      title: projects.title,
      description: projects.description,
      lookingFor: projects.lookingFor,
      status: projects.status,
    })
    .from(projects)
    .where(eq(projects.profileId, input.profileId))
    .orderBy(desc(projects.updatedAt))
    .limit(8);

  const projectBlock = projectRows
    .map(
      (p) =>
        `- ${p.title} (${p.status}): ${(p.description || "").slice(0, 200)}${
          p.lookingFor ? ` | looking for: ${p.lookingFor}` : ""
        }`,
    )
    .join("\n");

  return [
    `Name: ${input.profile.displayName}`,
    input.profile.headline ? `Headline: ${input.profile.headline}` : "",
    input.profile.findMeFor ? `Find me for: ${input.profile.findMeFor}` : "",
    input.profile.bio ? `Bio: ${input.profile.bio.slice(0, 400)}` : "",
    projectBlock ? `Projects:\n${projectBlock}` : "",
    packText ? `Persona signals:\n${packText}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function generatePortraitAction(options?: {
  refreshSpec?: boolean;
}): Promise<PortraitActionResult> {
  const actor = await requireActor();
  const refreshSpec = options?.refreshSpec ?? false;

  const [persona] = await db
    .select()
    .from(personas)
    .where(eq(personas.croxaneId, actor.croxane.id))
    .limit(1);

  if (!persona) {
    return { ok: false, error: "Import a Passport first." };
  }

  let spec = asSpec(persona.portraitSpec);

  try {
    await assertBudget(actor.profile.id, "portrait");

    if (refreshSpec || !hasRichVisualSpec(spec)) {
      const contextText = await buildPersonaContext({
        profile: actor.profile,
        personaId: persona.id,
        profileId: actor.profile.id,
      });
      if (!contextText.trim()) {
        return {
          ok: false,
          error: "Not enough Croxane context yet to invent a visual identity.",
        };
      }
      const described = await generateVisualIdentitySpec({ contextText });
      spec = { ...spec, ...described.spec };
      await recordUsage({
        profileId: actor.profile.id,
        croxaneId: actor.croxane.id,
        taskType: "portrait",
        model: described.model,
      });
      await db
        .update(personas)
        .set({
          portraitSpec: spec as Record<string, unknown>,
          updatedAt: new Date(),
        })
        .where(eq(personas.id, persona.id));
    }

    if (!hasRenderableSpec(spec)) {
      return {
        ok: false,
        error: "No portrait_spec available to generate from.",
      };
    }

    const result = await generatePortraitImage({
      personaId: persona.id,
      spec,
    });
    await recordUsage({
      profileId: actor.profile.id,
      croxaneId: actor.croxane.id,
      taskType: "portrait",
      model: result.model,
    });

    await db
      .update(personas)
      .set({
        portraitImageUrl: result.url.split("?")[0],
        portraitSpec: spec as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(personas.id, persona.id));

    revalidatePath("/croxane");
    revalidatePath("/home");
    revalidatePath("/welcome");
    return { ok: true, url: result.url, spec };
  } catch (error) {
    if (error instanceof AIError) {
      return { ok: false, error: error.message };
    }
    console.error("[portrait]", error);
    return { ok: false, error: "Portrait generation failed." };
  }
}

/** Describe + render in one pass (onboarding / refresh visual identity). */
export async function refreshVisualIdentityAction(): Promise<PortraitActionResult> {
  return generatePortraitAction({ refreshSpec: true });
}
