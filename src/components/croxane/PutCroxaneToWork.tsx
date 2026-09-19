"use client";

import { useState } from "react";
import { CroxaneMissionModal } from "@/components/croxane/CroxaneMissionModal";

type PutCroxaneToWorkProps = {
  croxaneActive: boolean;
  hasPersona: boolean;
};

export function PutCroxaneToWork({
  croxaneActive,
  hasPersona,
}: PutCroxaneToWorkProps) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center justify-center rounded-lg bg-croxane-coral px-4 py-3 text-sm font-semibold text-croxane-on-coral sm:w-auto"
      >
        Put my Croxane to work
      </button>
      <p className="mt-2 text-xs text-croxane-muted">
        Discover people from current work with a why-match. It will not invent
        results.
      </p>
      <CroxaneMissionModal
        open={open}
        onClose={() => setOpen(false)}
        croxaneActive={croxaneActive}
        hasPersona={hasPersona}
      />
    </div>
  );
}
