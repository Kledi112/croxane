"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { OnboardingBasePath } from "@/lib/onboarding/base-path";
import type { OnboardingVariant } from "@/components/onboarding/stepStyles";

const PASTE_STORAGE_KEY = "croxane-onboarding-paste";

const LINES = [
  "Reading what you're into.",
  "What you're building.",
  "What you keep coming back to.",
  "Who might be worth knowing.",
] as const;

type OnboardingAwakeningStepProps = {
  source: string;
  basePath: OnboardingBasePath;
  variant?: OnboardingVariant;
};

/**
 * Short emotional beat after a successful Persona import.
 * Auto-advances into the existing discoveries step.
 */
export function OnboardingAwakeningStep({
  source,
  basePath,
  variant = "app",
}: OnboardingAwakeningStepProps) {
  const router = useRouter();
  const [visibleCount, setVisibleCount] = useState(0);
  const [phase, setPhase] = useState<"reading" | "know">("reading");
  const nextHref = `${basePath}?step=discoveries&source=${encodeURIComponent(source)}`;

  useEffect(() => {
    try {
      sessionStorage.removeItem(PASTE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (phase !== "reading") return;

    if (visibleCount < LINES.length) {
      const t = window.setTimeout(
        () => setVisibleCount((n) => n + 1),
        visibleCount === 0 ? 700 : 900,
      );
      return () => window.clearTimeout(t);
    }

    const t = window.setTimeout(() => setPhase("know"), 1100);
    return () => window.clearTimeout(t);
  }, [phase, visibleCount]);

  useEffect(() => {
    if (phase !== "know") return;
    const t = window.setTimeout(() => {
      router.replace(nextHref);
    }, 1600);
    return () => window.clearTimeout(t);
  }, [phase, nextHref, router]);

  const rootClass =
    variant === "bridge" ? "onb-step onb-awaken" : "space-y-6 py-10";
  const statusClass =
    variant === "bridge"
      ? "onb-awaken-status"
      : "text-xs font-semibold uppercase tracking-[0.18em] text-croxane-coral";
  const lineClass =
    variant === "bridge"
      ? "onb-awaken-line"
      : "text-sm text-croxane-muted transition-opacity duration-700";
  const knowClass =
    variant === "bridge"
      ? "onb-awaken-know"
      : "font-display text-2xl font-semibold text-croxane-white";
  const dotClass =
    variant === "bridge"
      ? "onb-awaken-dot"
      : "mx-auto mb-6 h-2.5 w-2.5 animate-pulse rounded-full bg-croxane-coral";
  const continueClass =
    variant === "bridge"
      ? "onb-awaken-continue"
      : "mt-8 text-sm text-croxane-muted underline-offset-2 hover:underline";

  return (
    <section className={rootClass} aria-live="polite">
      <div className={dotClass} aria-hidden />

      {phase === "reading" ? (
        <>
          <p className={statusClass}>Croxane is waking up…</p>
          <ul
            className={
              variant === "bridge" ? "onb-awaken-lines" : "mt-6 space-y-3"
            }
          >
            {LINES.map((line, index) => (
              <li
                key={line}
                className={lineClass}
                data-visible={index < visibleCount}
                style={
                  variant === "app"
                    ? { opacity: index < visibleCount ? 1 : 0.15 }
                    : undefined
                }
              >
                {line}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className={knowClass}>I think I know you.</p>
      )}

      <Link href={nextHref} className={continueClass}>
        Continue
      </Link>
    </section>
  );
}
