"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  createMcpApiKeyAction,
  revokeMcpApiKeyAction,
} from "@/lib/actions/mcp-api-keys";

type KeyRow = {
  id: string;
  name: string;
  tokenPrefix: string;
  scopes: string[] | null;
  lastUsedAt: Date | string | null;
  revokedAt: Date | string | null;
  createdAt: Date | string;
};

type McpApiKeysSettingsProps = {
  keys: KeyRow[];
};

export function McpApiKeysSettings({ keys }: McpApiKeysSettingsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("Cursor");
  const [freshSecret, setFreshSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const active = keys.filter((k) => !k.revokedAt);
  const revoked = keys.filter((k) => k.revokedAt);

  return (
    <div>
      <div className="border-b border-croxane-border px-4 py-4">
        <h2 className="font-display text-xl font-bold text-croxane-white">
          MCP
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-croxane-muted">
          Personal API keys for Cursor and other MCP clients. Each key only
          acts as your Croxane — never someone else&apos;s.{" "}
          <code className="text-croxane-coral">search_people</code> shares
          your daily search-token allowance with web Search.
        </p>
      </div>

      {freshSecret ? (
        <div className="border-b border-croxane-border bg-croxane-charcoal/40 px-4 py-4">
          <p className="text-sm font-medium text-croxane-white">
            Copy your key now — it won&apos;t be shown again
          </p>
          <pre className="mt-2 overflow-x-auto rounded-lg border border-croxane-border bg-croxane-black p-3 text-xs break-all whitespace-pre-wrap text-croxane-coral">
            {freshSecret}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-lg bg-croxane-coral px-3 py-1.5 text-sm font-semibold text-croxane-on-coral"
              onClick={async () => {
                await navigator.clipboard.writeText(freshSecret);
                setCopied(true);
              }}
            >
              {copied ? "Copied" : "Copy key"}
            </button>
            <button
              type="button"
              className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-white"
              onClick={() => {
                setFreshSecret(null);
                setCopied(false);
                router.refresh();
              }}
            >
              Done
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-croxane-border bg-croxane-black p-3 text-[11px] text-croxane-muted">
            {`{
  "mcpServers": {
    "croxane": {
      "url": "http://localhost:3000/api/mcp",
      "headers": {
        "Authorization": "Bearer ${freshSecret}"
      }
    }
  }
}`}
          </pre>
          <p className="mt-2 text-xs text-croxane-muted">
            Paste the full key literally into mcp.json (or use{" "}
            <code className="text-croxane-white">$&#123;env:YOUR_VAR&#125;</code>{" "}
            only if that env var is set when Cursor starts). Reload MCP after
            editing.
          </p>
        </div>
      ) : null}

      <div className="border-b border-croxane-border px-4 py-4">
        <p className="text-[15px] font-medium text-croxane-white">
          Create a key
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            placeholder="Cursor laptop"
            className="min-w-0 flex-1 rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
          />
          <button
            type="button"
            disabled={pending}
            className="rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const result = await createMcpApiKeyAction(name);
                if (!result.ok) {
                  setError(result.error);
                  return;
                }
                setFreshSecret(result.secret);
                setCopied(false);
                router.refresh();
              });
            }}
          >
            {pending ? "Creating…" : "Create key"}
          </button>
        </div>
        {error ? <p className="mt-2 text-sm text-red-400">{error}</p> : null}
      </div>

      <div className="px-4 py-4">
        <p className="text-[15px] font-medium text-croxane-white">
          Active keys
        </p>
        {active.length === 0 ? (
          <p className="mt-2 text-sm text-croxane-muted">
            No keys yet. Create one to connect Cursor.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {active.map((k) => (
              <li
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-croxane-border bg-croxane-charcoal/40 px-3 py-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-croxane-white">
                    {k.name}
                  </p>
                  <p className="mt-0.5 text-xs text-croxane-muted">
                    {k.tokenPrefix}… · created{" "}
                    {new Date(k.createdAt).toLocaleDateString()}
                    {k.lastUsedAt
                      ? ` · last used ${new Date(k.lastUsedAt).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-white disabled:opacity-50"
                  onClick={() =>
                    startTransition(async () => {
                      await revokeMcpApiKeyAction(k.id);
                      router.refresh();
                    })
                  }
                >
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}

        {revoked.length > 0 ? (
          <div className="mt-6">
            <p className="text-sm font-medium text-croxane-muted">Revoked</p>
            <ul className="mt-2 space-y-1 text-xs text-croxane-muted">
              {revoked.map((k) => (
                <li key={k.id}>
                  {k.name} ({k.tokenPrefix}…)
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
