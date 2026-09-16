"use client";

import { useState } from "react";
import type { TokenProduct } from "@/lib/credits-catalog";

type TokensShopProps = {
  plans: TokenProduct[];
  topups: TokenProduct[];
};

export function TokensShop({ plans, topups }: TokensShopProps) {
  const [selected, setSelected] = useState<TokenProduct | null>(null);

  return (
    <>
      <section className="border-b border-croxane-border px-5 py-8">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Monthly plans
        </h2>
        <p className="mt-1 text-sm text-croxane-muted">
          Recurring Credits each month. Payment wiring comes next.
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {plans.map((plan) => (
            <li
              key={plan.id}
              className={`relative flex flex-col rounded-xl border p-4 ${
                plan.bestValue
                  ? "border-croxane-coral"
                  : "border-croxane-border"
              }`}
            >
              {plan.bestValue ? (
                <span className="absolute -top-2 right-3 rounded bg-croxane-coral px-2 py-0.5 text-[10px] font-semibold tracking-wide text-croxane-on-coral uppercase">
                  Best value
                </span>
              ) : null}
              <p className="font-display text-lg font-semibold text-croxane-white">
                {plan.name}
              </p>
              <p className="mt-1 text-2xl font-semibold text-croxane-white">
                ${plan.priceUsd}
                <span className="text-sm font-normal text-croxane-muted">
                  /mo
                </span>
              </p>
              <p className="mt-2 text-sm text-croxane-coral">
                {plan.tokens.toLocaleString()} Credits
              </p>
              <p className="mt-2 flex-1 text-xs text-croxane-muted">
                {plan.blurb}
              </p>
              <button
                type="button"
                onClick={() => setSelected(plan)}
                className="mt-4 inline-flex justify-center rounded-lg bg-croxane-coral px-3 py-2 text-sm font-semibold text-croxane-on-coral"
              >
                Subscribe
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-b border-croxane-border px-5 py-8">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Top-up packs
        </h2>
        <p className="mt-1 text-sm text-croxane-muted">
          One-time Credits when you need a burst.
        </p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {topups.map((pack) => {
            const rate = pack.priceUsd / pack.tokens;
            return (
              <li
                key={pack.id}
                className={`relative flex flex-col rounded-xl border p-4 ${
                  pack.bestValue
                    ? "border-croxane-coral"
                    : "border-croxane-border"
                }`}
              >
                {pack.bestValue ? (
                  <span className="absolute -top-2 right-3 rounded bg-croxane-coral px-2 py-0.5 text-[10px] font-semibold tracking-wide text-croxane-on-coral uppercase">
                    Best value
                  </span>
                ) : null}
                <p className="font-display text-lg font-semibold text-croxane-white">
                  {pack.name}
                </p>
                <p className="mt-1 text-2xl font-semibold text-croxane-white">
                  ${pack.priceUsd}
                </p>
                <p className="mt-2 text-sm text-croxane-coral">
                  {pack.tokens.toLocaleString()} Credits
                </p>
                <p className="mt-1 text-[11px] text-croxane-muted">
                  ~${rate.toFixed(3)} / Credit
                </p>
                <p className="mt-2 flex-1 text-xs text-croxane-muted">
                  {pack.blurb}
                </p>
                <button
                  type="button"
                  onClick={() => setSelected(pack)}
                  className="mt-4 inline-flex justify-center rounded-lg border border-croxane-border px-3 py-2 text-sm font-semibold text-croxane-white hover:border-croxane-coral"
                >
                  Buy credits
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-croxane-border bg-croxane-charcoal p-5 shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="checkout-title"
              className="font-display text-xl font-semibold text-croxane-white"
            >
              {selected.interval === "month" ? "Subscribe" : "Buy credits"}
            </h3>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-croxane-muted">Plan</dt>
                <dd className="text-croxane-white">{selected.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-croxane-muted">Credits</dt>
                <dd className="text-croxane-white">
                  {selected.tokens.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-croxane-muted">Price</dt>
                <dd className="text-croxane-white">
                  ${selected.priceUsd}
                  {selected.interval === "month" ? "/mo" : ""}
                </dd>
              </div>
            </dl>
            <p className="mt-4 rounded-lg border border-croxane-border bg-croxane-black/40 px-3 py-2 text-sm text-croxane-muted">
              Payment coming soon — no charge yet. Your balance will not change.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled
                className="inline-flex rounded-lg bg-croxane-coral/40 px-4 py-2.5 text-sm font-semibold text-croxane-on-coral cursor-not-allowed"
              >
                Continue to payment (soon)
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="inline-flex rounded-lg border border-croxane-border px-4 py-2.5 text-sm text-croxane-white hover:border-croxane-coral"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
