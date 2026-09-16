import { activateCroxaneAction } from "@/lib/actions/persona";
import {
  stepClasses,
  type OnboardingVariant,
} from "@/components/onboarding/stepStyles";

type OnboardingActivateStepProps = {
  variant?: OnboardingVariant;
};

export function OnboardingActivateStep({
  variant = "app",
}: OnboardingActivateStepProps) {
  const c = stepClasses(variant);

  return (
    <section className={c.section}>
      {variant === "bridge" ? (
        <p className={c.kicker}>Release</p>
      ) : null}
      <h2
        className={`${c.title}${variant === "bridge" ? " onb-activate-title" : ""}`}
      >
        Croxane is ready.
      </h2>
      <p className={c.copy}>
        Autonomy stays Assisted. You can review and correct the Persona on My
        Croxane after activation.
      </p>
      <form action={activateCroxaneAction} className={c.form}>
        <div className={c.actions}>
          <button type="submit" className={c.btnPrimary}>
            Let my Croxane loose
          </button>
        </div>
      </form>
    </section>
  );
}
