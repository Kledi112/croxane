"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import {
  createProjectAction,
  type ProjectActionResult,
} from "@/lib/actions/projects";

export function AddProjectButton() {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<
    ProjectActionResult | null,
    FormData
  >(createProjectAction, null);

  useEffect(() => {
    if (state?.ok) {
      setOpen(false);
      router.refresh();
    }
  }, [state, router]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-croxane-border bg-croxane-card px-3 py-2 text-sm font-medium text-croxane-white transition-colors hover:border-croxane-orange/50 hover:bg-croxane-charcoal"
      >
        <Plus className="h-4 w-4" strokeWidth={2} aria-hidden />
        Add project
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 px-4 py-6 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={() => setOpen(false)}
        >
          <div
            className="croxane-card w-full max-w-md overflow-hidden p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-croxane-muted uppercase">
                  Add project
                </p>
                <h3
                  id={titleId}
                  className="mt-1 font-display text-lg font-semibold text-croxane-white"
                >
                  New project
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full text-croxane-muted transition-colors hover:bg-croxane-charcoal hover:text-croxane-white"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form action={formAction} className="mt-5 space-y-3">
              <input
                name="title"
                required
                placeholder="Title"
                maxLength={120}
                autoFocus
                className="w-full rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2.5 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-orange"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  name="type"
                  defaultValue="project"
                  className="rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2.5 text-sm text-croxane-white outline-none focus:border-croxane-orange"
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
                  className="rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2.5 text-sm text-croxane-white outline-none focus:border-croxane-orange"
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
                rows={3}
                placeholder="What is it?"
                maxLength={2000}
                className="w-full resize-none rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2.5 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-orange"
              />
              <input
                name="lookingFor"
                placeholder="Looking for…"
                maxLength={500}
                className="w-full rounded-xl border border-croxane-border bg-croxane-charcoal px-3 py-2.5 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-orange"
              />
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-4 py-2 text-sm text-croxane-muted hover:text-croxane-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-xl bg-foreground px-4 py-2 text-sm font-semibold text-background disabled:opacity-50"
                >
                  {pending ? "Adding…" : "Add project"}
                </button>
              </div>
              {state && !state.ok ? (
                <p className="text-sm text-croxane-coral" role="alert">
                  {state.error}
                </p>
              ) : null}
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
