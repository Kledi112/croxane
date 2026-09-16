import type { OnboardingBasePath } from "@/lib/onboarding/base-path";

export type OnboardingVariant = "app" | "bridge";

export const ONBOARDING_STEPS = [
  "source",
  "prompt",
  "paste",
  "awakening",
  "discoveries",
  "portrait",
  "activate",
] as const;

export type OnboardingStepId = (typeof ONBOARDING_STEPS)[number];

export function getOnboardingStepIndex(step: string): number {
  const index = ONBOARDING_STEPS.indexOf(step as OnboardingStepId);
  return index >= 0 ? index : 0;
}

export function stepClasses(variant: OnboardingVariant) {
  if (variant === "bridge") {
    return {
      section: "onb-step",
      kicker: "onb-kicker",
      title: "onb-title",
      copy: "onb-copy",
      form: "onb-form",
      actions: "onb-actions",
      options: "onb-options",
      option: "onb-option",
      optionMark: "onb-option-mark",
      optionLabel: "onb-option-label",
      textarea: "onb-textarea",
      textareaMono: "onb-textarea onb-textarea-mono",
      btnPrimary: "onb-btn onb-btn-primary",
      btnGhost: "onb-btn onb-btn-ghost",
      error: "onb-error",
      list: "onb-list",
      listItem: "onb-list-item",
    };
  }

  return {
    section: "space-y-4 py-8",
    kicker: "text-xs text-croxane-muted",
    title: "font-display text-xl font-semibold text-croxane-white",
    copy: "text-sm text-croxane-muted",
    form: "space-y-4",
    actions: "flex flex-wrap gap-2",
    options: "space-y-2",
    option:
      "flex cursor-pointer items-center gap-3 rounded-xl border border-croxane-border px-4 py-3 text-sm text-croxane-white has-[:checked]:border-croxane-coral has-[:checked]:bg-croxane-coral/10",
    optionMark: "sr-only",
    optionLabel: "",
    textarea:
      "w-full rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white outline-none focus:border-croxane-coral",
    textareaMono:
      "w-full resize-y rounded-xl border border-croxane-border bg-croxane-charcoal p-3 font-mono text-xs leading-relaxed text-croxane-muted outline-none focus:border-croxane-coral",
    btnPrimary:
      "rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral",
    btnGhost:
      "rounded-lg border border-croxane-border px-4 py-2 text-sm text-croxane-muted",
    error: "text-sm text-croxane-coral",
    list: "space-y-3",
    listItem:
      "rounded-xl border border-croxane-border bg-croxane-charcoal/50 p-4 text-sm text-croxane-white",
  };
}

export type StepClassNames = ReturnType<typeof stepClasses>;

export type SharedStepProps = {
  source: string;
  basePath: OnboardingBasePath;
  variant?: OnboardingVariant;
};
