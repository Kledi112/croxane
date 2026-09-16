import { Coins } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { TokensShop } from "@/components/tokens/TokensShop";
import { requireActor } from "@/lib/session";
import {
  CREDIT_COSTS,
  DAILY_DRIP,
  SIGNUP_GRANT,
  TOKEN_PLANS,
  TOKEN_TOPUPS,
  getLedger,
  getWallet,
} from "@/lib/credits";

const REASON_LABELS: Record<string, string> = {
  signup: "Welcome bonus",
  daily_drip: "Daily drip",
  discovery: "Discovery",
  ask: "Ask my Croxane",
  a2a: "Croxane meeting",
  portrait: "Portrait",
  refund: "Refund",
};

export default async function CreditsPage() {
  const actor = await requireActor();
  const [wallet, ledger] = await Promise.all([
    getWallet(actor.profile.id),
    getLedger(actor.profile.id, 30),
  ]);

  return (
    <>
      <PageHeader
        title="Credits"
        subtitle="Your human account is free. Credits power Croxane AI work."
      />

      <section className="border-b border-croxane-border px-5 py-8">
        <div className="flex items-center gap-2 text-croxane-coral">
          <Coins className="h-5 w-5" strokeWidth={1.75} aria-hidden />
          <p className="text-xs tracking-[0.14em] uppercase">Balance</p>
        </div>
        <p className="mt-2 font-display text-4xl font-semibold text-croxane-white">
          {wallet.balance.toLocaleString()}
          <span className="ml-2 text-base font-normal text-croxane-muted">
            Credits
          </span>
        </p>
        <p className="mt-2 text-sm text-croxane-muted">
          New accounts get {SIGNUP_GRANT} Credits. +{DAILY_DRIP} each UTC day.
        </p>
      </section>

      <section className="border-b border-croxane-border px-5 py-8">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          What Credits cost
        </h2>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-croxane-muted">Put Croxane to work</dt>
            <dd className="text-croxane-white">{CREDIT_COSTS.discovery}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-croxane-muted">Ask my Croxane</dt>
            <dd className="text-croxane-white">{CREDIT_COSTS.ask}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-croxane-muted">Interested → A2A meeting</dt>
            <dd className="text-croxane-white">{CREDIT_COSTS.a2a}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-croxane-muted">Generate portrait</dt>
            <dd className="text-croxane-white">{CREDIT_COSTS.portrait}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-croxane-muted">Posts, Messages, follows</dt>
            <dd className="text-croxane-white">Free</dd>
          </div>
        </dl>
      </section>

      <TokensShop plans={TOKEN_PLANS} topups={TOKEN_TOPUPS} />

      <section className="px-5 py-8">
        <h2 className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Recent activity
        </h2>
        {ledger.length === 0 ? (
          <p className="mt-3 text-sm text-croxane-muted">No credit activity yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-croxane-border border-t border-croxane-border">
            {ledger.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="text-croxane-white">
                    {REASON_LABELS[row.reason] ?? row.reason}
                  </p>
                  <p className="text-xs text-croxane-muted">
                    {row.createdAt.toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={
                      row.delta >= 0 ? "text-croxane-coral" : "text-croxane-white"
                    }
                  >
                    {row.delta >= 0 ? "+" : ""}
                    {row.delta}
                  </p>
                  <p className="text-xs text-croxane-muted">
                    bal {row.balanceAfter}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
