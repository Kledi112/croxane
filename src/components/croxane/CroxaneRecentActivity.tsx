import { croxaneActivitySentence } from "@/lib/social-language";

type ActivityEventRow = {
  id: string;
  type: string;
  payload: unknown;
  createdAt: Date;
};

type CroxaneRecentActivityProps = {
  events: ActivityEventRow[];
};

export function CroxaneRecentActivity({ events }: CroxaneRecentActivityProps) {
  if (events.length === 0) return null;

  return (
    <section className="border-b border-croxane-border px-5 py-6">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
        Recent activity
      </h2>
      <ul className="mt-3 space-y-2">
        {events.map((event) => {
          const payload = event.payload as Record<string, unknown> | null;
          return (
            <li key={event.id} className="text-sm text-croxane-white">
              <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-croxane-coral align-middle" />
              {croxaneActivitySentence(event.type, payload)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
