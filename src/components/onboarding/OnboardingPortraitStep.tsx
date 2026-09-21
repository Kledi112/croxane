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
  const formLanguage = portraitSpec?.form_language
    ? String(portraitSpec.form_language)
    : undefined;
  const texture = portraitSpec?.texture
    ? String(portraitSpec.texture)
    : undefined;
  const motif = portraitSpec?.motif ? String(portraitSpec.motif) : undefined;

  return (
    <section className={c.section}>
      <p className={c.kicker}>
        {variant === "bridge" ? "Visual identity" : "This is how I see you."}
      </p>
      <h2 className={c.title}>Your Croxane emblem</h2>
      <p className={c.copy}>
        An abstract visual identity from what your AI knows about you — not a
        portrait of your face.
      </p>
      <div className={variant === "bridge" ? "onb-portrait" : "mt-4"}>
        <PortraitPanel
          title={title}
          summary={summary}
          motifs={motifs}
          mood={mood}
          formLanguage={formLanguage}
          texture={texture}
          motif={motif}
          imageUrl={portraitImageUrl}
          showGenerate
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
