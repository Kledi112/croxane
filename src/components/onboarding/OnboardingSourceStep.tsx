import {
  stepClasses,
  type SharedStepProps,
} from "@/components/onboarding/stepStyles";

const SOURCES = [
  { id: "ChatGPT", mark: "G" },
  { id: "Claude", mark: "C" },
  { id: "Gemini", mark: "✦" },
  { id: "Other", mark: "AI" },
] as const;

/** Server-rendered form — works even if client JS fails to hydrate on LAN IPs. */
export function OnboardingSourceStep({
  source,
  basePath,
  variant = "app",
}: SharedStepProps) {
  const c = stepClasses(variant);

  return (
    <section className={c.section}>
      <p className={c.kicker}>Bring your AI</p>
      <h2 className={c.title}>Bring the AI that knows you.</h2>
      <p className={c.copy}>Which AI have you talked to the most?</p>

      <form action={basePath} method="get" className={c.form}>
        <input type="hidden" name="step" value="prompt" />
        <fieldset className={c.options}>
          <legend className="sr-only">Choose your AI</legend>
          {SOURCES.map((option) => (
            <label key={option.id} className={c.option}>
              <input
                type="radio"
                name="source"
                value={option.id}
                defaultChecked={source === option.id}
                required
                className={
                  variant === "app" ? "size-4 accent-croxane-coral" : undefined
                }
              />
              {variant === "bridge" ? (
                <span className={c.optionMark} aria-hidden>
                  {option.mark}
                </span>
              ) : null}
              <span className={c.optionLabel || undefined}>{option.id}</span>
            </label>
          ))}
        </fieldset>
        <div className={c.actions}>
          <button type="submit" className={c.btnPrimary}>
            Continue
          </button>
        </div>
      </form>
    </section>
  );
}
