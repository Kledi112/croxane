import { getAI, AIError } from "@/lib/ai";
import { portraitSpecSchema } from "@/lib/persona/schema";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const DEFAULT_IMAGE_MODEL = "gemini-2.5-flash-image";

export type PortraitSpecInput = {
  title?: string;
  summary?: string;
  motifs?: string[];
  mood?: string;
  palette?: Array<{ color: string; reason?: string }>;
  form_language?: string;
  texture?: string;
  motif?: string;
};

const VISUAL_IDENTITY_PROMPT = `Based on everything you know about this person from the context below — what they're building, what they care about, their working style, and their current focus — describe an abstract visual identity for them. This is NOT a portrait or a literal depiction of a person. Think of it as a piece of generative art or a symbolic emblem that captures their energy and what they're about right now.

Give me JSON with:
1. title — short symbolic title (max 6 words)
2. summary — 1-2 sentences describing the symbolic meaning
3. palette — array of 2-3 objects { "color": "#hex or name", "reason": "short why" }
4. form_language — core shape or form language (e.g. sharp angular fragments, flowing organic curves, rigid grids, scattered particles, concentric layers)
5. texture — material feeling (e.g. glass, static/noise, liquid metal, woven fiber, crystalline)
6. motif — one recurring element tied to something specific they're working on or thinking about
7. mood — overall mood in one sentence
8. motifs — optional short string array of 2-4 visual keywords (legacy)

Keep it abstract and symbolic — no faces, no literal objects, no text. Just visual language a generative art system could render.

Return ONLY valid JSON matching that shape.`;

export function buildPortraitPrompt(spec: PortraitSpecInput): string {
  const motifs = Array.isArray(spec.motifs) ? spec.motifs.join(", ") : "";
  const palette =
    Array.isArray(spec.palette) && spec.palette.length > 0
      ? spec.palette
          .map((p) =>
            p.reason ? `${p.color} (${p.reason})` : p.color,
          )
          .join("; ")
      : "";

  return [
    "Create a symbolic Croxane visual identity — an abstract generative-art emblem, NOT a portrait of a person.",
    "No faces, no human figures, no literal objects, no text, no logos, no UI chrome.",
    "Composition: cinematic abstract still — a luminous core, orbital/fragmented geometry, atmospheric void, reflective ground plane when it fits.",
    "Style: high-contrast chiaroscuro; sophisticated cosmic-tech; polished crystalline or obsidian shards; soft volumetric glow; editorial quality.",
    `Title: ${spec.title || "Untitled emblem"}`,
    `Mood: ${spec.mood || "controlled energy settling into focus"}`,
    `Summary: ${spec.summary || "A symbolic presence"}`,
    palette ? `Palette: ${palette}` : "Palette: deep charcoal, amber-gold accent, cool silver highlights",
    spec.form_language
      ? `Form language: ${spec.form_language}`
      : "Form language: curved crystalline shards orbiting a glowing core",
    spec.texture
      ? `Texture / material: ${spec.texture}`
      : "Texture / material: polished obsidian and liquid light",
    spec.motif
      ? `Recurring motif: ${spec.motif}`
      : motifs
        ? `Motifs: ${motifs}`
        : "Motif: a thin vertical axis of light through an orbital ring",
    motifs && !spec.motif ? `Additional motifs: ${motifs}` : "",
    "Square composition, suitable as a profile emblem and large hero artwork.",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateVisualIdentitySpec(input: {
  contextText: string;
}): Promise<{ spec: PortraitSpecInput; model: string }> {
  const ai = getAI();
  const prompt = [
    VISUAL_IDENTITY_PROMPT,
    "",
    "Context about this person:",
    input.contextText.slice(0, 8000),
  ].join("\n");

  const result = await ai.completeJson(prompt);
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.text);
  } catch {
    throw new AIError("Could not parse visual identity JSON", "parse");
  }

  const validated = portraitSpecSchema.safeParse(parsed);
  if (!validated.success) {
    throw new AIError("Visual identity JSON failed validation", "parse");
  }

  const data = validated.data;
  return {
    model: result.model,
    spec: {
      title: data.title,
      summary: data.summary,
      motifs: data.motifs,
      mood: data.mood,
      palette: data.palette,
      form_language: data.form_language,
      texture: data.texture,
      motif: data.motif,
    },
  };
}

/**
 * Generate a portrait PNG via Gemini image model and save under public/portraits.
 * Soft-fails by throwing AIError (caller shows honest message).
 */
export async function generatePortraitImage(input: {
  personaId: string;
  spec: PortraitSpecInput;
}): Promise<{ url: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AIError(
      "GEMINI_API_KEY is not set. Add it to .env.local.",
      "missing_key",
    );
  }

  const model =
    process.env.GEMINI_IMAGE_MODEL?.trim() || DEFAULT_IMAGE_MODEL;
  const prompt = buildPortraitPrompt(input.spec);

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseModalities: ["TEXT", "IMAGE"],
        },
      }),
    });
  } catch (error) {
    throw new AIError(
      error instanceof Error ? error.message : "Portrait request failed",
      "http",
    );
  }

  const raw = await res.text();
  if (!res.ok) {
    const lower = raw.toLowerCase();
    if (
      lower.includes("429") ||
      lower.includes("quota") ||
      lower.includes("resource_exhausted") ||
      lower.includes("limit: 0")
    ) {
      throw new AIError(
        "Gemini image generation is unavailable on this free-tier key (quota). Portrait spec is kept; enable billing or try later.",
        "quota",
      );
    }
    throw new AIError(
      `Portrait generation failed (${res.status}): ${raw.slice(0, 200)}`,
      "http",
    );
  }

  let data: {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string };
          text?: string;
        }>;
      };
    }>;
  };
  try {
    data = JSON.parse(raw) as typeof data;
  } catch {
    throw new AIError("Could not parse portrait response", "parse");
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((p) => p.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    throw new AIError(
      "No image returned by Gemini. This model may require a paid tier.",
      "parse",
    );
  }

  const mime = imagePart.inlineData.mimeType || "image/png";
  const ext = mime.includes("jpeg") || mime.includes("jpg") ? "jpg" : "png";
  const buffer = Buffer.from(imagePart.inlineData.data, "base64");

  const dir = path.join(process.cwd(), "public", "portraits");
  await mkdir(dir, { recursive: true });
  const filename = `${input.personaId}.${ext}`;
  await writeFile(path.join(dir, filename), buffer);

  const url = `/portraits/${filename}?v=${Date.now()}`;
  return { url, model };
}
