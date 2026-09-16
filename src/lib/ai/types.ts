export type EmbedResult = {
  values: number[];
  model: string;
};

export type CompleteJsonResult = {
  text: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
};

export interface AIProvider {
  embed(text: string): Promise<EmbedResult>;
  completeJson(prompt: string): Promise<CompleteJsonResult>;
}

export class AIError extends Error {
  constructor(
    message: string,
    public readonly code: "missing_key" | "quota" | "http" | "parse" | "budget",
  ) {
    super(message);
    this.name = "AIError";
  }
}

export const EMBEDDING_DIMENSIONS = 768;
