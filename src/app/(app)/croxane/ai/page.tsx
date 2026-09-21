import Link from "next/link";
import { requireActor } from "@/lib/session";
import { listMcpApiKeys } from "@/lib/mcp/api-keys";
import { McpApiKeysSettings } from "@/components/settings/McpApiKeysSettings";

export default async function CroxaneAiPage() {
  const actor = await requireActor();
  const keys = await listMcpApiKeys(actor.profile.id);
  const connected = keys.some((k) => !k.revokedAt);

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
          Connect Croxane to your AI
        </h1>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-croxane-muted">
          Let your AI search Croxane and help keep your profile and projects
          current.
        </p>
        <p
          className={`mt-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
            connected
              ? "bg-croxane-green-soft text-croxane-green"
              : "bg-croxane-charcoal text-croxane-muted"
          }`}
        >
          {connected ? "Connected" : "Not connected"}
        </p>
      </div>

      <section className="border-b border-croxane-border px-5 py-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          What your AI can do
        </p>
        <ul className="mt-3 space-y-2 text-sm text-croxane-white">
          <li>Find people</li>
          <li>Find projects</li>
          <li>Explore the network</li>
          <li>Understand your Croxane</li>
          <li>Suggest updates (you Accept or Reject)</li>
        </ul>
      </section>

      <section className="border-b border-croxane-border px-5 py-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Simple setup
        </p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-croxane-muted">
          <li>Create a key below</li>
          <li>Connect it in Cursor (or your MCP client)</li>
          <li>Ask your AI to search Croxane or keep you current</li>
        </ol>
      </section>

      <details className="border-b border-croxane-border px-5 py-4">
        <summary className="cursor-pointer text-sm text-croxane-muted">
          Advanced — API keys &amp; MCP endpoint
        </summary>
        <div className="mt-4 -mx-5">
          <McpApiKeysSettings keys={keys} />
        </div>
      </details>
    </div>
  );
}
