/** Human label for the AI chosen on the source step. */
export function sourceLabel(source: string): string {
  if (source === "Other") return "your AI";
  return source;
}
