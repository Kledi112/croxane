import { PageHeader } from "@/components/ui/PageHeader";
import { requireActor } from "@/lib/session";
import { profileHasPersona } from "@/lib/persona/queries";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";

type OnboardingPageProps = {
  searchParams: Promise<{ step?: string; source?: string; error?: string }>;
};

const SOURCES = new Set(["ChatGPT", "Claude", "Gemini", "Other"]);

export default async function OnboardingPage({
  searchParams,
}: OnboardingPageProps) {
  const actor = await requireActor();
  const { croxane } = await profileHasPersona(actor.profile.id);
  const params = await searchParams;

  const step = params.step ?? "source";
  const source = SOURCES.has(params.source ?? "")
    ? (params.source as string)
    : "ChatGPT";
  const error = params.error ? decodeURIComponent(params.error) : undefined;

  return (
    <>
      <PageHeader
        title="Awaken your Croxane"
        subtitle="Your AI already knows you."
      />
      <div className="px-5">
        <OnboardingFlow
          croxane={croxane}
          basePath="/onboarding"
          step={step}
          source={source}
          error={error}
          variant="app"
          showFinishLater={croxane?.status !== "active"}
          finishLaterHint="You can keep exploring and come back here anytime."
        />
      </div>
    </>
  );
}
