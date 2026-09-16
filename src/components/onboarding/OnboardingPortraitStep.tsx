import Link from "next/link";
import { PortraitPanel } from "@/components/croxane/PortraitPanel";
import {
  stepClasses,
  type SharedStepProps,
} from "@/components/onboarding/stepStyles";

type OnboardingPortraitStepProps = SharedStepProps & {
  portraitSpec: Record<string, unknown> | null;
  portraitImageUrl?: string | null;
};

export function OnboardingPortraitStep({
  source,
  portraitSpec,
  portraitImageUrl,
  basePath,
  variant = "app",
}: OnboardingPortraitStepProps) {
  const c = stepClasses(variant);
  const title = portraitSpec?.title
    ? String(portraitSpec.title)
    : "Untitled portrait";
  const summary = portraitSpec?.summary
    ? String(portraitSpec.summary)
    : "We'll sketch your portrait once more of you comes through.";
  const motifs = Array.isArray(portraitSpec?.motifs)
    ? (portraitSpec.motifs as string[])
    : undefined;
  const mood = portraitSpec?.mood ? String(portraitSpec.mood) : undefined;

  return (
    <section className={c.section}>
      <p className={c.kicker}>
        {variant === "bridge" ? "Portrait" : "This is how I see you."}
      </p>
      <h2 className={c.title}>Your Croxane Portrait</h2>
      <p className={c.copy}>
        Created from what your AI has learned about you.
      </p>
      <div className={variant === "bridge" ? "onb-portrait" : "mt-4"}>
        <PortraitPanel
          title={title}
          summary={summary}
          motifs={motifs}
          mood={mood}
          imageUrl={portraitImageUrl}
          showGenerate={Boolean(portraitSpec?.title || portraitSpec?.summary)}
        />
      </div>
      <div className={c.actions}>
        <Link
          href={`${basePath}?step=activate&source=${encodeURIComponent(source)}`}
          className={c.btnPrimary}
        >
          Continue
        </Link>
      </div>
    </section>
  );
}
