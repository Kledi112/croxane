import Link from "next/link";
import { CROXANE_PERSONA_PROMPT } from "@/lib/persona/prompt";
import { CopyPromptButton } from "@/components/onboarding/CopyPromptButton";
import { sourceLabel } from "@/components/onboarding/sourceLabel";
import {
  stepClasses,
  type SharedStepProps,
} from "@/components/onboarding/stepStyles";

const PROMPT_ID = "croxane-persona-prompt";

/** Server-rendered — navigation via real links/forms, no React state required. */
export function OnboardingPromptStep({
  source,
  basePath,
  variant = "app",
}: SharedStepProps) {
  const c = stepClasses(variant);
  const ai = sourceLabel(source);
  const pasteHref = `${basePath}?step=paste&source=${encodeURIComponent(source)}`;
  const backHref = `${basePath}?step=source&source=${encodeURIComponent(source)}`;
  const guideClass =
    variant === "bridge" ? "onb-guide" : "mt-5 space-y-2 text-sm text-croxane-muted";
  const guideItemClass =
    variant === "bridge" ? "onb-guide-item" : "flex gap-2";
  const guideNumClass =
    variant === "bridge"
      ? "onb-guide-num"
      : "font-medium text-croxane-coral";
  const detailsClass =
    variant === "bridge"
      ? "onb-prompt-details"
      : "mt-3 rounded-xl border border-croxane-border bg-croxane-charcoal/40 p-3";
  const summaryClass =
    variant === "bridge"
      ? "onb-prompt-summary"
      : "cursor-pointer text-sm text-croxane-muted underline-offset-2 hover:underline";

  return (
    <section className={c.section}>
      <p className={c.kicker}>Ask your AI</p>
      <h2 className={c.title}>Let&apos;s see what your AI knows about you.</h2>
      <p className={c.copy}>
        We&apos;ll give it one prompt to create your Croxane Persona.
      </p>

      <p
        className={
          variant === "bridge"
            ? "onb-privacy"
            : "mt-3 flex items-start gap-2 text-xs leading-relaxed text-croxane-muted"
        }
      >
        <span
          className={
            variant === "bridge"
              ? "onb-privacy-icon"
              : "mt-0.5 shrink-0 text-croxane-coral/70"
          }
          aria-hidden
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </span>
        <span>
          Built for privacy. Your AI is instructed to leave out sensitive
          information. You choose what becomes part of your Croxane.
        </span>
      </p>

      {/* Keep prompt available for progressive enhancement / View prompt */}
      <textarea
        id={PROMPT_ID}
        readOnly
        value={CROXANE_PERSONA_PROMPT}
        rows={1}
        tabIndex={-1}
        aria-hidden
        className={
          variant === "bridge"
            ? "onb-prompt-sr"
            : "sr-only"
        }
      />

      <div className={variant === "bridge" ? "onb-prompt-primary" : "mt-5"}>
        <CopyPromptButton
          text={CROXANE_PERSONA_PROMPT}
          targetId={PROMPT_ID}
          className={
            variant === "bridge"
              ? "onb-btn onb-btn-primary"
              : "rounded-lg bg-croxane-coral px-4 py-2.5 text-sm font-semibold text-croxane-on-coral"
          }
        />
      </div>

      <ol className={guideClass} aria-label="How to get your answer">
        <li className={guideItemClass}>
          <span className={guideNumClass} aria-hidden>
            1
          </span>
          <span>Copy the prompt</span>
        </li>
        <li className={guideItemClass}>
          <span className={guideNumClass} aria-hidden>
            2
          </span>
          <span>Paste it into {ai}</span>
        </li>
        <li className={guideItemClass}>
          <span className={guideNumClass} aria-hidden>
            3
          </span>
          <span>
            Copy {ai}&apos;s answer and come back here
          </span>
        </li>
      </ol>

      <details className={detailsClass}>
        <summary className={summaryClass}>View prompt</summary>
        <pre
          className={
            variant === "bridge"
              ? "onb-prompt-pre"
              : "mt-3 max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed text-croxane-muted"
          }
        >
          {CROXANE_PERSONA_PROMPT}
        </pre>
      </details>

      <div className={c.actions}>
        <Link href={pasteHref} className={c.btnPrimary}>
          I&apos;ve got my answer →
        </Link>
        <Link href={backHref} className={c.btnGhost}>
          Back
        </Link>
      </div>
    </section>
  );
}
