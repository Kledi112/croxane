import Link from "next/link";
import { requireActor } from "@/lib/session";
import { McpProposalsPanel } from "@/components/croxane/McpProposalsPanel";
import { listPendingMcpProposals } from "@/lib/actions/mcp-proposals";
import { verifyIdentityAction } from "@/lib/actions/projects";

export default async function CroxaneUpdatesPage() {
  const actor = await requireActor();
  const proposals = await listPendingMcpProposals(actor.profile.id);

  return (
    <div>
      <div className="border-b border-croxane-border px-5 py-5">
        <Link
          href="/croxane"
          className="text-xs text-croxane-muted hover:text-croxane-orange"
        >
          ← My Croxane
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold text-croxane-white">
          Suggested by your AI
        </h1>
        <p className="mt-1 text-sm text-croxane-muted">
          Nothing changes until you accept. Your AI proposes — you decide.
        </p>
      </div>

      {proposals.length > 0 ? (
        <McpProposalsPanel proposals={proposals} />
      ) : (
        <section className="border-b border-croxane-border px-5 py-8">
          <p className="text-sm text-croxane-muted">
            No pending suggestions. When your AI notices something that should
            change, it lands here.
          </p>
          <Link
            href="/croxane/ai"
            className="mt-3 inline-block text-sm text-croxane-orange hover:underline"
          >
            Connect your AI →
          </Link>
        </section>
      )}

      <section className="px-5 py-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Freshness
        </p>
        <p className="mt-2 text-sm text-croxane-muted">
          Confirm your public identity is still accurate.
        </p>
        <form
          action={async () => {
            "use server";
            await verifyIdentityAction();
          }}
          className="mt-3"
        >
          <button
            type="submit"
            className="rounded-xl border border-croxane-border px-4 py-2 text-sm font-medium text-croxane-white hover:border-croxane-orange"
          >
            Still current ✓
          </button>
        </form>
      </section>
    </div>
  );
}
