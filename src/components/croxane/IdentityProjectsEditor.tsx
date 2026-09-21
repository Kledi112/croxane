"use client";

import { useActionState } from "react";
import {
  createProjectAction,
  updateProfileIdentityAction,
  verifyIdentityAction,
  verifyProjectAction,
  type ProjectActionResult,
} from "@/lib/actions/projects";

type ProjectRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  description: string | null;
  lookingFor: string | null;
  verifiedAt: Date | string | null;
};

type IdentityProjectsEditorProps = {
  headline: string | null;
  findMeFor: string | null;
  location: string | null;
  identityVerifiedAt: Date | string | null;
  projects: ProjectRow[];
  /** When false, hide the projects list (page already renders it). */
  showProjectList?: boolean;
};

export function IdentityProjectsEditor({
  headline,
  findMeFor,
  location,
  identityVerifiedAt,
  projects,
  showProjectList = true,
}: IdentityProjectsEditorProps) {
  const [identityState, identityAction, identityPending] = useActionState<
    ProjectActionResult | null,
    FormData
  >(updateProfileIdentityAction, null);
  const [projectState, projectAction, projectPending] = useActionState<
    ProjectActionResult | null,
    FormData
  >(createProjectAction, null);

  return (
    <div className="space-y-8 border-b border-croxane-border px-5 py-6">
      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-croxane-white">
            Public identity
          </h2>
          <button
            type="button"
            className="text-xs text-croxane-coral hover:underline"
            onClick={() => verifyIdentityAction()}
          >
            Still current?
          </button>
        </div>
        <p className="mt-1 text-xs text-croxane-muted">
          {identityVerifiedAt
            ? `Verified ${new Date(identityVerifiedAt).toLocaleDateString()}`
            : "Not verified yet"}
        </p>
        <form action={identityAction} className="mt-4 space-y-3">
          <label className="block text-xs text-croxane-muted">
            Headline
            <input
              name="headline"
              defaultValue={headline ?? ""}
              maxLength={160}
              className="mt-1 w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            />
          </label>
          <label className="block text-xs text-croxane-muted">
            Find me for
            <input
              name="findMeFor"
              defaultValue={findMeFor ?? ""}
              maxLength={300}
              placeholder="AI video · Creator partnerships"
              className="mt-1 w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            />
          </label>
          <label className="block text-xs text-croxane-muted">
            Location
            <input
              name="location"
              defaultValue={location ?? ""}
              maxLength={80}
              className="mt-1 w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            />
          </label>
          <button
            type="submit"
            disabled={identityPending}
            className="rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-50"
          >
            {identityPending ? "Saving…" : "Save identity"}
          </button>
          {identityState && !identityState.ok ? (
            <p className="text-sm text-croxane-coral">{identityState.error}</p>
          ) : null}
        </form>
      </section>

      <section>
        <h2 className="text-sm font-medium text-croxane-white">Projects</h2>
        {showProjectList ? (
          <ul className="mt-3 space-y-2">
            {projects.map((p) => (
              <li
                key={p.id}
                className="rounded-xl border border-croxane-border px-3 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-croxane-white">
                      {p.title}
                    </p>
                    <p className="text-xs text-croxane-muted">
                      {p.type} · {p.status}
                      {p.verifiedAt
                        ? ` · Verified ${new Date(p.verifiedAt).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="shrink-0 text-[10px] text-croxane-coral hover:underline"
                    onClick={() => verifyProjectAction(p.id)}
                  >
                    Still current?
                  </button>
                </div>
                {p.description ? (
                  <p className="mt-1 text-xs text-croxane-muted">
                    {p.description}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        <form action={projectAction} className={`${showProjectList ? "mt-4" : "mt-3"} space-y-3`}>
          <p className="text-xs font-medium tracking-wide text-croxane-muted uppercase">
            Add project
          </p>
          <input
            name="title"
            required
            placeholder="Title"
            maxLength={120}
            className="w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              name="type"
              defaultValue="project"
              className="rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            >
              <option value="startup">Startup</option>
              <option value="project">Project</option>
              <option value="creative_work">Creative work</option>
              <option value="content_series">Content series</option>
              <option value="research">Research</option>
              <option value="open_source">Open source</option>
              <option value="product">Product</option>
              <option value="other">Other</option>
            </select>
            <select
              name="status"
              defaultValue="building"
              className="rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            >
              <option value="idea">Idea</option>
              <option value="building">Building</option>
              <option value="live">Live</option>
              <option value="paused">Paused</option>
              <option value="shipped">Shipped</option>
            </select>
          </div>
          <textarea
            name="description"
            rows={2}
            placeholder="What is it?"
            maxLength={2000}
            className="w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
          />
          <input
            name="lookingFor"
            placeholder="Looking for…"
            maxLength={500}
            className="w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
          />
          <button
            type="submit"
            disabled={projectPending}
            className="rounded-lg border border-croxane-border px-4 py-2 text-sm text-croxane-white hover:border-croxane-coral disabled:opacity-50"
          >
            {projectPending ? "Adding…" : "Add project"}
          </button>
          {projectState && !projectState.ok ? (
            <p className="text-sm text-croxane-coral">{projectState.error}</p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
