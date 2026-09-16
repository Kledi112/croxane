import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  AIError,
  type AIProvider,
  type CompleteJsonResult,
  type EmbedResult,
  EMBEDDING_DIMENSIONS,
} from "@/lib/ai/types";

const DEFAULT_EMBED = "gemini-embedding-001";
const DEFAULT_CHAT = "gemini-2.5-flash";

export function createGeminiProvider(): AIProvider {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AIError(
      "GEMINI_API_KEY is not set. Add it to .env.local.",
      "missing_key",
    );
  }

  const embedModel =
    process.env.GEMINI_EMBED_MODEL?.trim() || DEFAULT_EMBED;
  const chatModel =
    process.env.GEMINI_CHAT_MODEL?.trim() || DEFAULT_CHAT;

  const client = new GoogleGenerativeAI(apiKey);

  return {
    async embed(text: string): Promise<EmbedResult> {
      const truncated = text.slice(0, 8000);
      try {
        const model = client.getGenerativeModel({ model: embedModel });
        // SDK types lag the API; outputDimensionality is supported by gemini-embedding-001.
        const result = await model.embedContent({
          content: { role: "user", parts: [{ text: truncated }] },
          outputDimensionality: EMBEDDING_DIMENSIONS,
        } as Parameters<typeof model.embedContent>[0]);
        const values = result.embedding.values;
        if (!values?.length) {
          throw new AIError("Empty embedding from Gemini", "parse");
        }
        const fixed =
          values.length >= EMBEDDING_DIMENSIONS
            ? values.slice(0, EMBEDDING_DIMENSIONS)
            : [
                ...values,
                ...Array(EMBEDDING_DIMENSIONS - values.length).fill(0),
              ];
        return { values: fixed, model: embedModel };
      } catch (error) {
        throw mapGeminiError(error);
      }
    },

    async completeJson(prompt: string): Promise<CompleteJsonResult> {
      try {
        const model = client.getGenerativeModel({
          model: chatModel,
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        });
        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const usage = result.response.usageMetadata;
        return {
          text,
          model: chatModel,
          inputTokens: usage?.promptTokenCount,
          outputTokens: usage?.candidatesTokenCount,
        };
      } catch (error) {
        throw mapGeminiError(error);
      }
    },
  };
}

function mapGeminiError(error: unknown): AIError {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();
  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota exceeded") ||
    lower.includes("rate limit") ||
    lower.includes("ratelimit")
  ) {
    return new AIError(
      "Gemini free-tier quota or rate limit hit. Try again later.",
      "quota",
    );
  }
  if (lower.includes("api key") || lower.includes("403")) {
    return new AIError("Gemini API key rejected.", "http");
  }
  if (lower.includes("404") || lower.includes("not found") || lower.includes("no longer")) {
    return new AIError(
      `Gemini model not available (${message.slice(0, 160)})`,
      "http",
    );
  }
  return new AIError(message || "Gemini request failed", "http");
}
