"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  acceptMcpProposalAction,
  rejectMcpProposalAction,
} from "@/lib/actions/mcp-proposals";
import type {
  McpCroxaneUpdatePayload,
  McpPassportImportPayload,
  McpProfileUpdatePayload,
  McpProjectArchivePayload,
  McpProjectCreatePayload,
  McpProjectUpdatePayload,
  McpProposalPayload,
} from "@db/schema";

type ProposalRow = {
  id: string;
  kind: string;
  payload: McpProposalPayload;
  createdAt: Date | string;
};

type McpProposalsPanelProps = {
  proposals: ProposalRow[];
  /** home = tighter empty-aware block; default = croxane section */
  variant?: "default" | "home";
};

export function McpProposalsPanel({
  proposals,
  variant = "default",
}: McpProposalsPanelProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (proposals.length === 0) {
    if (variant !== "home") return null;
    return (
      <section className="rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-5">
        <h2 className="text-sm font-semibold text-croxane-white">
          Pending MCP proposals
        </h2>
        <p className="mt-2 text-sm text-croxane-muted">
          When your AI proposes updates, they land here for Accept or Reject.
        </p>
        <Link
          href="/croxane/ai"
          className="mt-3 inline-block text-sm font-semibold text-croxane-coral hover:underline"
        >
          Connect your AI →
        </Link>
      </section>
    );
  }

  return (
    <section
      className={
        variant === "home"
          ? "rounded-2xl border border-croxane-border bg-croxane-charcoal/40 px-4 py-5"
          : "border-b border-croxane-border px-5 py-6"
      }
    >
      <h2 className="text-sm font-medium text-croxane-white">
        Suggested by your AI
      </h2>
      <p className="mt-1 text-xs text-croxane-muted">
        Nothing is live until you Accept.
      </p>
      <ul className="mt-4 space-y-4">
        {proposals.map((p) => (
          <li
            key={p.id}
            className="rounded-xl border border-croxane-border bg-croxane-charcoal p-4"
          >
            <p className="text-xs text-croxane-muted">
              <span className="text-croxane-white">{labelForKind(p.kind)}</span>
              {" · "}
              {new Date(p.createdAt).toLocaleString()}
            </p>
            <ProposalBody kind={p.kind} payload={p.payload} />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={pending}
                className="rounded-lg bg-croxane-coral px-3 py-1.5 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
                onClick={() =>
                  startTransition(async () => {
                    await acceptMcpProposalAction(p.id);
                    router.refresh();
                  })
                }
              >
                Accept
              </button>
              <button
                type="button"
                disabled={pending}
                className="rounded-lg border border-croxane-border px-3 py-1.5 text-sm text-croxane-white disabled:opacity-50"
                onClick={() =>
                  startTransition(async () => {
                    await rejectMcpProposalAction(p.id);
                    router.refresh();
                  })
                }
              >
                Reject
              </button>
            </div>
          </li>
        ))}
      </ul>
      {variant === "home" ? (
        <Link
          href="/croxane"
          className="mt-4 inline-block text-xs text-croxane-coral hover:underline"
        >
          Open My Croxane →
        </Link>
      ) : null}
    </section>
  );
}

function labelForKind(kind: string): string {
  switch (kind) {
    case "project_update":
      return "Project update";
    case "project_create":
      return "New project";
    case "project_archive":
      return "Archive project";
    case "profile_update":
      return "Profile update";
    case "passport_import":
      return "Passport import";
    case "croxane_update":
      return "Croxane package update";
    default:
      return kind;
  }
}

function ProposalBody({
  kind,
  payload,
}: {
  kind: string;
  payload: McpProposalPayload;
}) {
  if (kind === "project_update") {
    const p = payload as McpProjectUpdatePayload;
    return (
      <>
        {p.note ? (
          <p className="mt-2 text-sm text-croxane-white">{p.note}</p>
        ) : null}
        <p className="mt-2 text-xs text-croxane-muted">
          Project <code className="text-croxane-white">{p.projectId}</code>
        </p>
        <FieldDiff before={p.before} patch={p.patch} />
      </>
    );
  }

  if (kind === "project_create") {
    const p = payload as McpProjectCreatePayload;
    return (
      <>
        {p.note ? (
          <p className="mt-2 text-sm text-croxane-white">{p.note}</p>
        ) : null}
        <dl className="mt-3 space-y-1 text-sm text-croxane-white">
          <div>
            <span className="text-croxane-muted">Title: </span>
            {p.project.title}
          </div>
          {p.project.status ? (
            <div>
              <span className="text-croxane-muted">Status: </span>
              {p.project.status}
            </div>
          ) : null}
          {p.project.lookingFor ? (
            <div>
              <span className="text-croxane-muted">Looking for: </span>
              {p.project.lookingFor}
            </div>
          ) : null}
        </dl>
      </>
    );
  }

  if (kind === "project_archive") {
    const p = payload as McpProjectArchivePayload;
    return (
      <>
        {p.note ? (
          <p className="mt-2 text-sm text-croxane-white">{p.note}</p>
        ) : null}
        <p className="mt-2 text-sm text-croxane-white">
          Archive <strong>{p.before.title}</strong> (currently {p.before.status}
          )
        </p>
      </>
    );
  }

  if (kind === "profile_update") {
    const p = payload as McpProfileUpdatePayload;
    return (
      <>
        {p.note ? (
          <p className="mt-2 text-sm text-croxane-white">{p.note}</p>
        ) : null}
        <FieldDiff before={p.before} patch={p.patch} />
      </>
    );
  }

  if (kind === "passport_import") {
    const p = payload as McpPassportImportPayload;
    return (
      <>
        {p.note ? (
          <p className="mt-2 text-sm text-croxane-white">{p.note}</p>
        ) : null}
        <p className="mt-2 text-sm text-croxane-muted">
          Replaces persona items from a CROXANE_PASSPORT import
          {p.sourceAi ? ` (source: ${p.sourceAi})` : ""}.
        </p>
      </>
    );
  }

  if (kind === "croxane_update") {
    const p = payload as McpCroxaneUpdatePayload;
    return (
      <>
        {p.summary ? (
          <p className="mt-2 text-sm text-croxane-white">{p.summary}</p>
        ) : null}
        {p.note ? (
          <p className="mt-1 text-sm text-croxane-muted">{p.note}</p>
        ) : null}
        <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-croxane-white">
          {p.ops.map((op, i) => (
            <li key={i}>
              <code className="text-croxane-coral">{op.op}</code>
              {op.op === "project_update" || op.op === "project_archive"
                ? ` · ${op.projectId.slice(0, 8)}…`
                : ""}
              {op.op === "project_create" ? ` · ${op.project.title}` : ""}
              {op.op === "persona_item_create"
                ? ` · ${op.item.category}`
                : ""}
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <pre className="mt-2 overflow-x-auto text-xs text-croxane-muted">
      {JSON.stringify(payload, null, 2)}
    </pre>
  );
}

function FieldDiff({
  before,
  patch,
}: {
  before: Record<string, unknown>;
  patch: Record<string, unknown>;
}) {
  const fields = Object.keys(patch);
  return (
    <dl className="mt-3 space-y-2 text-sm">
      {fields.map((key) => (
        <div key={key}>
          <dt className="text-xs uppercase tracking-wide text-croxane-muted">
            {key}
          </dt>
          <dd className="text-croxane-white">
            <span className="text-croxane-muted line-through">
              {formatVal(before[key])}
            </span>
            {" → "}
            <span>{formatVal(patch[key])}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatVal(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  return String(v);
}
