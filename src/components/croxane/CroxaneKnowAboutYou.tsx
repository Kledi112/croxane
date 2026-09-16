import type { PersonaItem } from "@db/schema";

const LIVE_STATUSES = new Set(["CURRENT", "EMERGING", "RECURRING"]);

const GROUPS: Array<{
  title: string;
  categories: string[];
}> = [
  {
    title: "Interests",
    categories: ["current_interests", "long_term_interests"],
  },
  { title: "Projects", categories: ["projects"] },
  { title: "Skills", categories: ["skills"] },
  { title: "Goals", categories: ["goals"] },
  {
    title: "Patterns I've noticed",
    categories: ["behavioral_patterns", "social_style", "traits"],
  },
];

function itemsFor(
  items: PersonaItem[],
  categories: string[],
  limit: number,
): PersonaItem[] {
  return items
    .filter(
      (item) =>
        categories.includes(item.category) &&
        LIVE_STATUSES.has(item.status ?? "CURRENT") &&
        item.privacyLevel !== "PRIVATE",
    )
    .slice(0, limit);
}

type CroxaneKnowAboutYouProps = {
  items: PersonaItem[];
  portraitSummary?: string | null;
};

export function CroxaneKnowAboutYou({
  items,
  portraitSummary,
}: CroxaneKnowAboutYouProps) {
  const groups = GROUPS.map((group) => ({
    title: group.title,
    items: itemsFor(items, group.categories, 4),
  })).filter((g) => g.items.length > 0);

  if (groups.length === 0 && !portraitSummary) return null;

  return (
    <section className="border-b border-croxane-border px-5 py-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
        What I know about you
      </h2>
      {portraitSummary ? (
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-croxane-white">
          {portraitSummary}
        </p>
      ) : null}
      <div className="mt-4 space-y-5">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="text-[10px] tracking-wide text-croxane-muted uppercase">
              {group.title}
            </h3>
            <ul className="mt-2 space-y-1.5">
              {group.items.map((item) => (
                <li key={item.id} className="text-sm text-croxane-white">
                  {item.content.trim()}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
