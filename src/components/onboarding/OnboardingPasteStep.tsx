"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { importPassportFormAction } from "@/lib/actions/persona";
import { sourceLabel } from "@/components/onboarding/sourceLabel";
import type { OnboardingBasePath } from "@/lib/onboarding/base-path";
import type { OnboardingVariant } from "@/components/onboarding/stepStyles";
import { stepClasses } from "@/components/onboarding/stepStyles";

const PASTE_STORAGE_KEY = "croxane-onboarding-paste";

type OnboardingPasteStepProps = {
  source: string;
  error?: string;
  basePath: OnboardingBasePath;
  variant?: OnboardingVariant;
};

function friendlyError(source: string): string {
  return `We couldn't quite read that response. Make sure you copied the full answer from ${sourceLabel(source)} and try again.`;
}

/** Client form so paste survives a failed import redirect. */
export function OnboardingPasteStep({
  source,
  error,
  basePath,
  variant = "app",
}: OnboardingPasteStepProps) {
  const c = stepClasses(variant);
  const ai = sourceLabel(source);
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const restored = useRef(false);

  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const saved = sessionStorage.getItem(PASTE_STORAGE_KEY);
      if (saved) setValue(saved);
    } catch {
      // ignore storage failures
    }
  }, []);

  function persist(next: string) {
    setValue(next);
    try {
      if (next) sessionStorage.setItem(PASTE_STORAGE_KEY, next);
      else sessionStorage.removeItem(PASTE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function onSubmit() {
    setSubmitting(true);
    try {
      if (value) sessionStorage.setItem(PASTE_STORAGE_KEY, value);
    } catch {
      // ignore
    }
  }

  // Clear stored paste after a successful redirect away from this step —
  // awakening/discoveries load clears via awakening step; also clear when no error
  // and user navigates forward. Awakening clears storage explicitly.

  const helpClass =
    variant === "bridge"
      ? "onb-help"
      : "mt-3 text-sm text-croxane-muted";
  const helpBodyClass =
    variant === "bridge"
      ? "onb-help-body"
      : "mt-2 space-y-2 text-xs leading-relaxed text-croxane-muted";

  return (
    <section className={c.section}>
      <p className={c.kicker}>Bring it back</p>
      <h2 className={c.title}>Now bring your AI back to Croxane.</h2>
      <p className={c.copy}>
        Paste the answer {ai} gave you. We&apos;ll take care of the rest.
      </p>

      <form
        action={importPassportFormAction}
        className={c.form}
        onSubmit={onSubmit}
      >
        <input type="hidden" name="sourceAi" value={source} />
        <input type="hidden" name="basePath" value={basePath} />
        <textarea
          name="passport"
          required
          rows={variant === "bridge" ? 6 : 14}
          className={c.textarea}
          placeholder="Paste your AI's answer here..."
          value={value}
          onChange={(e) => persist(e.target.value)}
          disabled={submitting}
        />
        <p
          className={
            variant === "bridge"
              ? "onb-reassure"
              : "mt-2 text-xs text-croxane-muted"
          }
        >
          You&apos;ll be able to review what your Croxane knows.
        </p>
        {error ? (
          <p className={c.error} role="alert">
            {friendlyError(source)}
          </p>
        ) : null}

        <details className={helpClass}>
          <summary>Having trouble?</summary>
          <div className={helpBodyClass}>
            <p>
              Make sure you copied {ai}&apos;s <strong>full</strong> reply —
              from the first line to the last.
            </p>
            <p>
              If {ai} asked clarifying questions, ask it to finish and give you
              the complete Croxane Persona answer, then paste that here.
            </p>
            {error ? (
              <p className={variant === "bridge" ? "onb-help-tech" : "opacity-80"}>
                Detail: {error}
              </p>
            ) : null}
          </div>
        </details>

        <div className={c.actions}>
          <button
            type="submit"
            className={c.btnPrimary}
            disabled={submitting}
          >
            {submitting ? "Awakening…" : "Awaken my Croxane →"}
          </button>
          <Link
            href={`${basePath}?step=prompt&source=${encodeURIComponent(source)}`}
            className={c.btnGhost}
          >
            Back
          </Link>
        </div>
      </form>
    </section>
  );
}
