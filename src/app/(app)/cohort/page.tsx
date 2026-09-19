import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { requireActor } from "@/lib/session";
import { isOperatorUsername } from "@/lib/invite";
import { getCohortMetrics } from "@/lib/cohort-metrics";

export default async function CohortPage() {
  const actor = await requireActor();
  if (!isOperatorUsername(actor.profile.username)) {
    notFound();
  }

  const metrics = await getCohortMetrics();

  const rows: { label: string; value: string }[] = [
    { label: "Members", value: `${metrics.members} / ${metrics.cap}` },
    { label: "Passports", value: String(metrics.passports) },
    { label: "Awake Croxanes", value: String(metrics.awakened) },
    { label: "Identity verified", value: String(metrics.identityVerified) },
    { label: "Pending recommendations", value: String(metrics.pendingRecs) },
  ];

  return (
    <>
      <PageHeader
        title="Cohort"
        subtitle="Primary metric: awakened passports and pending why-matches. Do not wire payments until discovery quality is clear."
      />
      <ul className="divide-y divide-croxane-border">
        {rows.map((row) => (
          <li
            key={row.label}
            className="flex items-baseline justify-between gap-4 px-5 py-4"
          >
            <span className="text-sm text-croxane-muted">{row.label}</span>
            <span className="font-display text-lg text-croxane-white">
              {row.value}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
