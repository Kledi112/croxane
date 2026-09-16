import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { AIError } from "@/lib/ai/types";

const DEFAULT_IMAGE_MODEL = "gemini-2.5-flash-image";

export type PortraitSpecInput = {
  title?: string;
  summary?: string;
  motifs?: string[];
  mood?: string;
};

export function buildPortraitPrompt(spec: PortraitSpecInput): string {
  const motifs = Array.isArray(spec.motifs) ? spec.motifs.join(", ") : "";
  return [
    "Create a symbolic Croxane portrait illustration — an AI representative identity mark, not a realistic photo of a real person.",
    "Style: charcoal black, white, soft coral accent light; atmospheric, minimal, editorial; no purple gradients, no cyberpunk neon, no robot face.",
    `Title: ${spec.title || "Untitled portrait"}`,
    `Mood: ${spec.mood || "curious, precise"}`,
    `Summary: ${spec.summary || "A symbolic presence"}`,
    motifs ? `Motifs: ${motifs}` : "",
    "Square composition, suitable as a profile portrait.",
  ]
    .filter(Boolean)
    .join("\n");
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
      content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string }; text?: string }> };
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
