export function parseExploreQuery(value?: string, maxLen = 500): string {
  if (!value) return "";
  return value.trim().replace(/^@+/, "").slice(0, maxLen);
}
