import { requireActor } from "@/lib/session";
import { profileHasPersona } from "@/lib/persona/queries";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { getOnboardingStepIndex } from "@/components/onboarding/stepStyles";

type WelcomePageProps = {
  searchParams: Promise<{ step?: string; source?: string; error?: string }>;
};

const SOURCES = new Set(["ChatGPT", "Claude", "Gemini", "Other"]);

export default async function WelcomePage({ searchParams }: WelcomePageProps) {
  const actor = await requireActor();
  const { croxane } = await profileHasPersona(actor.profile.id);
  const params = await searchParams;

  const step = params.step ?? "source";
  const source = SOURCES.has(params.source ?? "")
    ? (params.source as string)
    : "ChatGPT";
  const error = params.error ? decodeURIComponent(params.error) : undefined;
  const stepIndex = getOnboardingStepIndex(step);
  const isFirstStep = stepIndex === 0;
  const isAwakening = step === "awakening";

  return (
    <>
      {isAwakening ? null : isFirstStep ? (
        <div className="welcome-hero">
          <p className="welcome-hero-brand">Croxane</p>
          <p className="welcome-hero-line">
            Welcome,{" "}
            <span className="welcome-hero-name">{actor.profile.displayName}</span>
            .
          </p>
        </div>
      ) : (
        <div className="welcome-hero welcome-hero-compact">
          <p className="welcome-hero-brand">Croxane</p>
        </div>
      )}

      <div className="welcome-stage">
        <OnboardingFlow
          croxane={croxane}
          basePath="/welcome"
          step={step}
          source={source}
          error={error}
          variant="bridge"
          showFinishLater={croxane?.status !== "active"}
          finishLaterHint="You can explore the app and finish awakening anytime."
        />
      </div>
    </>
  );
}
