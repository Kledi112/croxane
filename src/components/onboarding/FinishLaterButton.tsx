import { deferOnboardingAction } from "@/lib/actions/onboarding";

type FinishLaterButtonProps = {
  className?: string;
  label?: string;
};

export function FinishLaterButton({
  className = "text-sm text-croxane-muted transition-colors hover:text-croxane-white",
  label = "Finish later",
}: FinishLaterButtonProps) {
  return (
    <form action={deferOnboardingAction}>
      <button type="submit" className={className}>
        {label}
      </button>
    </form>
  );
}
