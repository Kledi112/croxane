import type { PersonaItem } from "@db/schema";

const LIVE_STATUSES = new Set(["CURRENT", "EMERGING", "RECURRING"]);

type CroxaneLookingForProps = {
  items: PersonaItem[];
  lastIntent?: string | null;
};

export function CroxaneLookingFor({
  items,
  lastIntent,
}: CroxaneLookingForProps) {
  const looking = items
    .filter(
      (item) =>
        item.category === "people_worth_meeting" &&
        LIVE_STATUSES.has(item.status ?? "CURRENT"),
    )
    .slice(0, 6);

  if (looking.length === 0 && !lastIntent) return null;

  return (
    <section className="border-b border-croxane-border px-5 py-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
        What my Croxane is looking for
      </h2>
      {lastIntent ? (
        <p className="mt-3 text-sm text-croxane-coral">
          Latest focus: {lastIntent}
        </p>
      ) : null}
      {looking.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {looking.map((item) => (
            <li key={item.id} className="text-sm text-croxane-white">
              {item.content.trim()}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
