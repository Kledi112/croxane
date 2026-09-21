import Link from "next/link";
import { PutCroxaneToWork } from "@/components/croxane/PutCroxaneToWork";
import { getLastDiscoveryEvent, getPendingRecommendationCount } from "@/lib/recommendations";
import type { Croxane, Persona } from "@db/schema";

type ActivationChecklistProps = {
  croxane: Croxane;
  persona: Persona | null;
  profileId: string;
};

export async function ActivationChecklist({
  croxane,
  persona,
  profileId,
}: ActivationChecklistProps) {
  const [pending, last] = await Promise.all([
    getPendingRecommendationCount(profileId),
    getLastDiscoveryEvent(profileId),
  ]);

  const steps = [
    {
      done: Boolean(persona),
      label: "Passport imported",
      href: persona ? null : "/welcome",
    },
    {
      done: croxane.status === "active",
      label: "Croxane awake",
      href: croxane.status === "active" ? null : "/welcome",
    },
    {
      done: Boolean(last),
      label: "First look around the network",
      href: last ? null : "/croxane",
    },
    {
      done: pending > 0,
      label: pending > 0 ? `${pending} people to review` : "Review a recommendation",
      href: pending > 0 ? "/croxane/updates" : null,
    },
  ];

  const complete = steps.every((s) => s.done);
  if (complete) return null;

  return (
    <section className="border-b border-croxane-border px-5 py-5">
      <h2 className="text-sm font-medium text-croxane-white">Get into the loop</h2>
      <ul className="mt-3 space-y-2">
        {steps.map((step) => (
          <li key={step.label} className="flex items-center gap-2 text-sm">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                step.done ? "bg-croxane-coral" : "bg-croxane-muted"
              }`}
            />
            {step.href && !step.done ? (
              <Link href={step.href} className="text-croxane-coral hover:underline">
                {step.label}
              </Link>
            ) : (
              <span className={step.done ? "text-croxane-muted" : "text-croxane-white"}>
                {step.label}
              </span>
            )}
          </li>
        ))}
      </ul>
      {croxane.status === "active" && persona && !last ? (
        <div className="mt-4">
          <PutCroxaneToWork croxaneActive hasPersona />
        </div>
      ) : null}
    </section>
  );
}
