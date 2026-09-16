"use client";

import { useState } from "react";
import type { HomeDiscovery } from "@/lib/home-demo";

type CroxaneDiscoveriesProps = {
  discoveries: HomeDiscovery[];
  onPutToWork: () => void;
};

export function CroxaneDiscoveries({
  discoveries,
  onPutToWork,
}: CroxaneDiscoveriesProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = discoveries.find((d) => d.id === openId) ?? null;

  return (
    <section className="rounded-2xl border border-croxane-border bg-croxane-charcoal/60 p-5">
      <div className="mb-1 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-croxane-coral" />
        <h2 className="text-xs font-semibold tracking-[0.16em] text-croxane-muted uppercase">
          Your Croxane
        </h2>
      </div>
      {discoveries.length > 0 ? (
        <p className="mb-4 text-xs text-croxane-muted">
          Found {discoveries.length}{" "}
          {discoveries.length === 1 ? "thing" : "things"} for you
        </p>
      ) : (
        <p className="mb-4 text-sm text-croxane-muted">
          Your Croxane is exploring.
        </p>
      )}

      <ul className="divide-y divide-croxane-border">
        {discoveries.map((item) => (
          <li key={item.id} className="py-3 first:pt-0 last:pb-0">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
              {item.kicker}
            </p>
            <p className="mt-1 text-sm font-medium text-croxane-white">
              {item.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-croxane-muted">
              {item.body}
            </p>
            <button
              type="button"
              onClick={() => setOpenId(item.id)}
              className="mt-1.5 text-xs text-croxane-coral hover:underline"
            >
              {item.cta} →
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={onPutToWork}
        className="mt-4 text-xs text-croxane-coral hover:underline"
      >
        Put my Croxane to work →
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 py-6 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="discovery-detail-title"
          onClick={() => setOpenId(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-croxane-border bg-croxane-charcoal p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
              {open.kicker}
            </p>
            <h3
              id="discovery-detail-title"
              className="mt-2 font-display text-lg font-semibold text-croxane-white"
            >
              {open.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
              {open.detail}
            </p>
            <button
              type="button"
              onClick={() => setOpenId(null)}
              className="mt-5 rounded-lg border border-croxane-border px-4 py-2 text-sm text-croxane-white hover:border-croxane-coral"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
