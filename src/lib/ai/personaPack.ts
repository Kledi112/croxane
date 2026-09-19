import { createHash } from "node:crypto";
import type { PersonaItem } from "@db/schema";

const MATCH_PRIVACY = new Set(["PUBLIC_SAFE", "DISCOVERABLE"]);

/** Current context first — stronger “why now” signal than generic traits. */
const PRIORITY_CATEGORIES = [
  "seeking",
  "offering",
  "projects",
  "stuck",
  "questions",
  "goals",
  "current_interests",
  "people_worth_meeting",
  "skills",
  "long_term_interests",
  "discoveries",
];

export type PersonaPackItem = {
  category: string;
  content: string;
  privacy_level: string;
};

/** Compact pack for matching — never includes PRIVATE or UNCERTAIN. */
export function buildMatchPersonaPack(
  items: PersonaItem[],
  maxItems = 24,
): PersonaPackItem[] {
  const filtered = items.filter((i) => MATCH_PRIVACY.has(i.privacyLevel));

  const prioritized = [
    ...PRIORITY_CATEGORIES.flatMap((cat) =>
      filtered.filter((i) => i.category === cat),
    ),
    ...filtered.filter((i) => !PRIORITY_CATEGORIES.includes(i.category)),
  ];

  const seen = new Set<string>();
  const pack: PersonaPackItem[] = [];
  for (const item of prioritized) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    pack.push({
      category: item.category,
      content: item.content.slice(0, 400),
      privacy_level: item.privacyLevel,
    });
    if (pack.length >= maxItems) break;
  }
  return pack;
}

export function personaPackToEmbedText(pack: PersonaPackItem[]): string {
  return pack
    .map((p) => `[${p.category}] ${p.content}`)
    .join("\n")
    .slice(0, 6000);
}

export function hashPersonaPackSource(pack: PersonaPackItem[]): string {
  const raw = pack
    .map((p) => `${p.category}|${p.privacy_level}|${p.content}`)
    .join("\n");
  return createHash("sha256").update(raw).digest("hex");
}
