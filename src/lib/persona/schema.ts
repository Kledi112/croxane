import { z } from "zod";

export const privacyLevelSchema = z.enum([
  "PUBLIC_SAFE",
  "DISCOVERABLE",
  "PRIVATE",
  "UNCERTAIN",
]);

export const personaStatusSchema = z.enum([
  "CURRENT",
  "RECURRING",
  "EMERGING",
  "PARKED",
  "HISTORICAL",
]);

export const personaCategorySchema = z.enum([
  "current_interests",
  "long_term_interests",
  "projects",
  "questions",
  "goals",
  "skills",
  "people_worth_meeting",
  "seeking",
  "offering",
  "stuck",
  "social_style",
  "traits",
  "values",
  "behavioral_patterns",
  "attention_filter",
  "representation",
  "privacy",
  "uncertainties",
  "discoveries",
  "other",
]);

const scoreSchema = z.coerce.number().int().min(1).max(5);

export const passportItemSchema = z.object({
  category: personaCategorySchema,
  content: z.string().trim().min(1).max(2000),
  status: personaStatusSchema.optional().nullable(),
  importance: scoreSchema.optional().nullable(),
  confidence: scoreSchema.optional().nullable(),
  privacy_level: privacyLevelSchema.optional().nullable(),
  social_relevance: scoreSchema.optional().nullable(),
});

export const portraitSpecSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    summary: z.string().trim().min(1).max(500).optional(),
    motifs: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
    mood: z.string().trim().min(1).max(200).optional(),
    palette: z
      .array(
        z.object({
          color: z.string().trim().min(1).max(40),
          reason: z.string().trim().min(1).max(160).optional(),
        }),
      )
      .min(1)
      .max(4)
      .optional(),
    form_language: z.string().trim().min(1).max(240).optional(),
    texture: z.string().trim().min(1).max(160).optional(),
    motif: z.string().trim().min(1).max(160).optional(),
  })
  .passthrough();

export const seekingKindSchema = z.enum([
  "cofounder",
  "customer",
  "hire",
  "advisor",
  "peer",
  "skill",
  "intro",
  "other",
]);

export const seekingOfferingSchema = z.object({
  kind: seekingKindSchema,
  content: z.string().trim().min(1).max(2000),
});

export const croxanePassportSchema = z.object({
  version: z.string().default("1"),
  source_ai: z.string().trim().optional(),
  portrait_spec: portraitSpecSchema.optional().nullable(),
  discoveries: z.array(z.string().trim().min(1).max(500)).max(10).optional(),
  seeking: z.array(seekingOfferingSchema).max(12).optional(),
  offering: z.array(seekingOfferingSchema).max(12).optional(),
  items: z.array(passportItemSchema).min(1).max(200),
});

export type CroxanePassport = z.infer<typeof croxanePassportSchema>;
export type PassportItem = z.infer<typeof passportItemSchema>;
