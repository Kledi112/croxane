export function parseExploreQuery(value?: string): string {
  if (!value) return "";
  return value.trim().replace(/^@+/, "").slice(0, 80);
}
