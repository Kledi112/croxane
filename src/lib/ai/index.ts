import { createGeminiProvider } from "@/lib/ai/gemini";
import type { AIProvider } from "@/lib/ai/types";

let cached: AIProvider | null = null;

export function getAI(): AIProvider {
  if (!cached) {
    cached = createGeminiProvider();
  }
  return cached;
}

export { AIError, EMBEDDING_DIMENSIONS } from "@/lib/ai/types";
export {
  buildMatchPersonaPack,
  personaPackToEmbedText,
  hashPersonaPackSource,
} from "@/lib/ai/personaPack";
export {
  assertBudget,
  recordUsage,
  getTodayUsage,
  DAILY_EMBED_LIMIT,
  DAILY_RELEVANCE_LIMIT,
  DAILY_A2A_LIMIT,
  DAILY_ASK_LIMIT,
  DAILY_PORTRAIT_LIMIT,
} from "@/lib/ai/budgets";
export { embedPost, embedPersona, embedPersonaDetailed } from "@/lib/ai/embeddings";
export {
  runDiscoveryForProfile,
  maybeLightDiscoveryAfterPost,
} from "@/lib/ai/discovery";
export { runA2AMeeting } from "@/lib/ai/a2a";
