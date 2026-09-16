import Link from "next/link";
import type { HomeActivityLine } from "@/lib/home-demo";

type ActivityRailProps = {
  items: HomeActivityLine[];
  count: number;
};

export function ActivityRail({ items, count }: ActivityRailProps) {
  return (
    <section className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
      <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
        Activity
        <span className="ml-2 font-medium tracking-normal text-croxane-white">
          · {count}
        </span>
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-croxane-muted">Nothing new yet.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((item) => (
            <li key={item.id} className="text-sm text-croxane-white">
              {item.text}
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/activity"
        className="mt-3 inline-block text-xs text-croxane-coral hover:underline"
      >
        View all →
      </Link>
    </section>
  );
}
