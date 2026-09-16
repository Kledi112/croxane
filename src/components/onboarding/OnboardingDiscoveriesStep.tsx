import Link from "next/link";
import {
  stepClasses,
  type SharedStepProps,
} from "@/components/onboarding/stepStyles";

type OnboardingDiscoveriesStepProps = SharedStepProps & {
  discoveries: string[];
};

export function OnboardingDiscoveriesStep({
  source,
  discoveries,
  basePath,
  variant = "app",
}: OnboardingDiscoveriesStepProps) {
  const c = stepClasses(variant);
  const items =
    discoveries.length > 0
      ? discoveries
      : ["We're still learning what stands out about you."];

  return (
    <section className={c.section}>
      <p className={c.kicker}>
        {variant === "bridge" ? "Your Persona" : "I think I know you."}
      </p>
      <h2 className={c.title}>
        {variant === "bridge" ? "I think I know you." : "Discoveries"}
      </h2>
      <p className={c.copy}>
        What your AI already understood about you — not invented by Croxane.
      </p>
      <ul className={c.list}>
        {items.map((d) => (
          <li key={d} className={c.listItem}>
            {variant === "app" ? (
              <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-croxane-coral" />
            ) : null}
            {d}
          </li>
        ))}
      </ul>
      <div className={c.actions}>
        <Link
          href={`${basePath}?step=portrait&source=${encodeURIComponent(source)}`}
          className={c.btnPrimary}
        >
          Continue
        </Link>
      </div>
    </section>
  );
}
