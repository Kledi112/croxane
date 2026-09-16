import type { PersonaItem } from "@db/schema";

const LIVE_STATUSES = new Set(["CURRENT", "EMERGING", "RECURRING"]);

function topByCategory(items: PersonaItem[], category: string, limit: number) {
  return items
    .filter(
      (item) =>
        item.category === category &&
        LIVE_STATUSES.has(item.status ?? "CURRENT"),
    )
    .slice(0, limit);
}

type CroxaneAliveNowProps = {
  items: PersonaItem[];
  pendingCount: number;
  networkingReady: number;
};

export function CroxaneAliveNow({
  items,
  pendingCount,
  networkingReady,
}: CroxaneAliveNowProps) {
  const projects = topByCategory(items, "projects", 3);
  const questions = topByCategory(items, "questions", 2);
  const goals = topByCategory(items, "goals", 2);
  const lines = [...projects, ...questions, ...goals];

  if (
    lines.length === 0 &&
    pendingCount === 0 &&
    networkingReady === 0
  ) {
    return null;
  }

  return (
    <section className="border-b border-croxane-border px-5 py-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
        What&apos;s alive right now
      </h2>

      {(pendingCount > 0 || networkingReady > 0) && (
        <ul className="mt-3 space-y-1 text-sm text-croxane-coral">
          {pendingCount > 0 ? (
            <li>
              {pendingCount}{" "}
              {pendingCount === 1 ? "person" : "people"} waiting for you
            </li>
          ) : null}
          {networkingReady > 0 ? (
            <li>
              {networkingReady} networking{" "}
              {networkingReady === 1 ? "opportunity" : "opportunities"} ready
            </li>
          ) : null}
        </ul>
      )}

      {lines.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {lines.map((item) => (
            <li key={item.id} className="text-sm text-croxane-white">
              {item.content.trim()}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
