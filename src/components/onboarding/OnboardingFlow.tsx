import Link from "next/link";
import {
  getPersonaByCroxaneId,
  getPersonaItems,
} from "@/lib/persona/queries";
import { parsePassportPaste, pickDiscoveries } from "@/lib/persona/parse";
import { OnboardingSourceStep } from "@/components/onboarding/OnboardingSourceStep";
import { OnboardingPromptStep } from "@/components/onboarding/OnboardingPromptStep";
import { OnboardingPasteStep } from "@/components/onboarding/OnboardingPasteStep";
import { OnboardingAwakeningStep } from "@/components/onboarding/OnboardingAwakeningStep";
import { OnboardingDiscoveriesStep } from "@/components/onboarding/OnboardingDiscoveriesStep";
import { OnboardingPortraitStep } from "@/components/onboarding/OnboardingPortraitStep";
import { OnboardingActivateStep } from "@/components/onboarding/OnboardingActivateStep";
import { FinishLaterButton } from "@/components/onboarding/FinishLaterButton";
import type { OnboardingBasePath } from "@/lib/onboarding/base-path";
import type { OnboardingVariant } from "@/components/onboarding/stepStyles";
import type { Croxane } from "@db/schema";

type OnboardingFlowProps = {
  croxane: Croxane | null;
  basePath: OnboardingBasePath;
  step: string;
  source: string;
  error?: string;
  variant?: OnboardingVariant;
  showFinishLater?: boolean;
  finishLaterHint?: string;
};

export async function OnboardingFlow({
  croxane,
  basePath,
  step,
  source,
  error,
  variant = "app",
  showFinishLater = false,
  finishLaterHint,
}: OnboardingFlowProps) {
  const persona = croxane ? await getPersonaByCroxaneId(croxane.id) : null;

  let discoveries: string[] = [];
  let portraitSpec: Record<string, unknown> | null = null;

  if (persona && (step === "discoveries" || step === "portrait")) {
    portraitSpec =
      (persona.portraitSpec as Record<string, unknown> | null) ?? null;

    const parsed = parsePassportPaste(persona.rawImport);
    if (parsed.ok) {
      discoveries = pickDiscoveries(parsed.passport);
    } else {
      const items = await getPersonaItems(persona.id);
      discoveries = items
        .filter((i) => i.category === "discoveries")
        .map((i) => i.content)
        .slice(0, 3);
    }
  }

  return (
    <>
      {showFinishLater && croxane?.status !== "active" ? (
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-croxane-border pb-4">
          <p className="text-sm text-croxane-muted">
            {finishLaterHint ??
              "You can explore the app and finish awakening your Croxane anytime."}
          </p>
          <FinishLaterButton />
        </div>
      ) : null}

      {croxane?.status === "active" ? (
        <div className="mb-4 rounded-xl border border-croxane-border bg-croxane-charcoal/50 p-4 text-sm text-croxane-muted">
          Your Croxane is already active.{" "}
          <Link href="/croxane" className="text-croxane-coral hover:underline">
            Open My Croxane
          </Link>{" "}
          to edit, or bring a new Persona below to replace it.
        </div>
      ) : null}

      {step === "source" ? (
        <OnboardingSourceStep
          source={source}
          basePath={basePath}
          variant={variant}
        />
      ) : null}
      {step === "prompt" ? (
        <OnboardingPromptStep
          source={source}
          basePath={basePath}
          variant={variant}
        />
      ) : null}
      {step === "paste" ? (
        <OnboardingPasteStep
          source={source}
          error={error}
          basePath={basePath}
          variant={variant}
        />
      ) : null}
      {step === "awakening" ? (
        persona ? (
          <OnboardingAwakeningStep
            source={source}
            basePath={basePath}
            variant={variant}
          />
        ) : (
          <OnboardingPasteStep
            source={source}
            basePath={basePath}
            variant={variant}
          />
        )
      ) : null}
      {step === "discoveries" ? (
        <OnboardingDiscoveriesStep
          source={source}
          discoveries={discoveries}
          basePath={basePath}
          variant={variant}
        />
      ) : null}
      {step === "portrait" ? (
        <OnboardingPortraitStep
          source={source}
          portraitSpec={portraitSpec}
          portraitImageUrl={persona?.portraitImageUrl}
          basePath={basePath}
          variant={variant}
        />
      ) : null}
      {step === "activate" ? (
        <OnboardingActivateStep variant={variant} />
      ) : null}
    </>
  );
}
