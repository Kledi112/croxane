const ONBOARDING_BASE_PATHS = ["/welcome", "/onboarding"] as const;

export type OnboardingBasePath = (typeof ONBOARDING_BASE_PATHS)[number];

export function isOnboardingBasePath(value: unknown): value is OnboardingBasePath {
  return (
    typeof value === "string" &&
    (ONBOARDING_BASE_PATHS as readonly string[]).includes(value)
  );
}

export function resolveOnboardingBasePath(
  value: unknown,
  fallback: OnboardingBasePath = "/onboarding",
): OnboardingBasePath {
  return isOnboardingBasePath(value) ? value : fallback;
}
