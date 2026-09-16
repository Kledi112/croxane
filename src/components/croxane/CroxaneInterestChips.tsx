import type { PersonaItem } from "@db/schema";

const LIVE_STATUSES = new Set(["CURRENT", "EMERGING", "RECURRING"]);

function chipLabel(content: string) {
  const trimmed = content.trim();
  if (trimmed.length <= 48) return trimmed;
  return `${trimmed.slice(0, 45)}…`;
}

type InterestChip = {
  id: string;
  label: string;
  kind: "current" | "long_term";
};

export function selectInterestChips(items: PersonaItem[]): InterestChip[] {
  const chips: InterestChip[] = [];

  for (const item of items) {
    if (!LIVE_STATUSES.has(item.status ?? "CURRENT")) continue;
    if (item.category === "current_interests") {
      chips.push({
        id: item.id,
        label: chipLabel(item.content),
        kind: "current",
      });
    } else if (item.category === "long_term_interests") {
      chips.push({
        id: item.id,
        label: chipLabel(item.content),
        kind: "long_term",
      });
    }
  }

  return chips.slice(0, 16);
}

type CroxaneInterestChipsProps = {
  items: PersonaItem[];
};

export function CroxaneInterestChips({ items }: CroxaneInterestChipsProps) {
  const chips = selectInterestChips(items);
  if (chips.length === 0) return null;

  return (
    <section className="border-b border-croxane-border px-5 py-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
        What I&apos;m into
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li
            key={chip.id}
            className={
              chip.kind === "current"
                ? "rounded-lg border border-croxane-coral/40 bg-croxane-coral/10 px-3 py-1.5 text-sm text-croxane-white"
                : "rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-muted"
            }
          >
            {chip.label}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] text-croxane-muted">
        Brighter chips are current interests; quieter ones are longer-term.
      </p>
    </section>
  );
}
