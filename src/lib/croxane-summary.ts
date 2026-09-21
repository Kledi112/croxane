import type { PersonaItem } from "@db/schema";

const INTEREST_CATS = new Set([
  "current_interests",
  "long_term_interests",
]);
const LOOKING_CATS = new Set(["seeking"]);
const DOING_CATS = new Set(["projects", "goals"]);
const OFFERING_CATS = new Set(["offering", "skills"]);
const PEOPLE_CATS = new Set(["people_worth_meeting"]);
const REPRESENTATION_CATS = new Set(["representation"]);

function topContents(
  items: PersonaItem[],
  categories: Set<string>,
  limit = 4,
): string[] {
  return items
    .filter(
      (i) =>
        categories.has(i.category) &&
        (i.privacyLevel === "PUBLIC_SAFE" ||
          i.privacyLevel === "DISCOVERABLE" ||
          !i.privacyLevel),
    )
    .sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0))
    .slice(0, limit)
    .map((i) => i.content.trim())
    .filter(Boolean);
}

export function buildCroxaneSummary(items: PersonaItem[]) {
  return {
    doingNow: topContents(items, DOING_CATS, 1)[0] ?? null,
    interestedIn: topContents(items, INTEREST_CATS, 4),
    lookingFor: topContents(items, LOOKING_CATS, 3),
    canHelpWith: topContents(items, OFFERING_CATS, 3),
    peopleWorthMeeting: topContents(items, PEOPLE_CATS, 3),
    representation: topContents(items, REPRESENTATION_CATS, 1)[0] ?? null,
  };
}

export function relativeFreshness(date: Date | string | null | undefined) {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days <= 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  if (days < 7) return `Updated ${days} days ago`;
  if (days < 30) return `Updated ${Math.floor(days / 7)} weeks ago`;
  return `Updated ${d.toLocaleDateString()}`;
}
