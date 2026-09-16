"use client";

import { useState } from "react";

type CopyPromptButtonProps = {
  /** Preferred: copy this string directly (no DOM required). */
  text?: string;
  /** Fallback: read from an element by id when `text` is omitted. */
  targetId?: string;
  className?: string;
  idleLabel?: string;
  copiedLabel?: string;
};

export function CopyPromptButton({
  text,
  targetId,
  className = "rounded-lg bg-croxane-white px-4 py-2 text-sm font-semibold text-croxane-black",
  idleLabel = "Copy Croxane Prompt",
  copiedLabel = "✓ Prompt copied",
}: CopyPromptButtonProps) {
  const [label, setLabel] = useState(idleLabel);

  function resolveText(): string {
    if (text) return text;
    if (!targetId) return "";
    const el = document.getElementById(targetId);
    if (el instanceof HTMLTextAreaElement) return el.value;
    return el?.textContent ?? "";
  }

  async function onCopy() {
    const content = resolveText();

    if (!content) {
      setLabel("Nothing to copy");
      window.setTimeout(() => setLabel(idleLabel), 2000);
      return;
    }

    try {
      await navigator.clipboard.writeText(content);
      setLabel(copiedLabel);
      window.setTimeout(() => setLabel(idleLabel), 2200);
      return;
    } catch {
      // fall through — LAN / insecure contexts often block clipboard
    }

    // Temporary textarea for execCommand / manual select on http LAN
    const ta = document.createElement("textarea");
    ta.value = content;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "0";
    ta.style.width = "1px";
    ta.style.height = "1px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      const ok = document.execCommand("copy");
      setLabel(ok ? copiedLabel : "Selected — press Ctrl+C");
    } catch {
      setLabel("Selected — press Ctrl+C");
    }
    window.setTimeout(() => {
      ta.remove();
      setLabel(idleLabel);
    }, 2500);
  }

  return (
    <button
      type="button"
      className={className}
      onClick={() => void onCopy()}
    >
      {label}
    </button>
  );
}
