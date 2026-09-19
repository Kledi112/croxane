"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { PersonaItem } from "@db/schema";
import {
  createPersonaItemAction,
  deletePersonaItemAction,
  updatePersonaItemAction,
  type ActionResult,
} from "@/lib/actions/persona";

const initial: ActionResult | null = null;

const CATEGORIES = [
  "current_interests",
  "long_term_interests",
  "projects",
  "questions",
  "goals",
  "skills",
  "people_worth_meeting",
  "seeking",
  "offering",
  "stuck",
  "social_style",
  "traits",
  "values",
  "behavioral_patterns",
  "attention_filter",
  "representation",
  "privacy",
  "uncertainties",
  "discoveries",
  "other",
] as const;

const PRIVACY = [
  "PUBLIC_SAFE",
  "DISCOVERABLE",
  "PRIVATE",
  "UNCERTAIN",
] as const;

type PersonaEditorProps = {
  items: PersonaItem[];
};

export function PersonaEditor({ items }: PersonaEditorProps) {
  const router = useRouter();
  const [pendingDelete, startDelete] = useTransition();
  const [updateState, updateAction, updating] = useActionState(
    updatePersonaItemAction,
    initial,
  );
  const [createState, createAction, creating] = useActionState(
    createPersonaItemAction,
    initial,
  );

  const grouped = CATEGORIES.map((category) => ({
    category,
    items: items.filter((i) => i.category === category),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="space-y-8 px-5 py-6">
      {grouped.map((group) => (
        <section key={group.category}>
          <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
            {group.category.replaceAll("_", " ")}
          </h3>
          <ul className="space-y-4">
            {group.items.map((item) => (
              <li
                key={item.id}
                className="rounded-xl border border-croxane-border bg-croxane-charcoal/40 p-4"
              >
                <form action={updateAction} className="space-y-2">
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="category" value={item.category} />
                  <textarea
                    name="content"
                    defaultValue={item.content}
                    rows={3}
                    className="w-full rounded-lg border border-croxane-border bg-croxane-black px-3 py-2 text-sm text-croxane-white outline-none focus:border-croxane-coral"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      name="privacyLevel"
                      defaultValue={item.privacyLevel}
                      className="rounded-lg border border-croxane-border bg-croxane-black px-2 py-1.5 text-xs text-croxane-white"
                    >
                      {PRIVACY.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      disabled={updating}
                      className="rounded-lg border border-croxane-border px-3 py-1.5 text-xs text-croxane-muted hover:text-croxane-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      disabled={pendingDelete}
                      onClick={() =>
                        startDelete(async () => {
                          await deletePersonaItemAction(item.id);
                          router.refresh();
                        })
                      }
                      className="rounded-lg px-3 py-1.5 text-xs text-croxane-coral"
                    >
                      Delete
                    </button>
                  </div>
                </form>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {updateState && !updateState.ok ? (
        <p className="text-sm text-croxane-coral">{updateState.error}</p>
      ) : null}

      <section className="border-t border-croxane-border pt-6">
        <h3 className="mb-3 text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
          Add item
        </h3>
        <form action={createAction} className="space-y-2">
          <select
            name="category"
            className="w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white"
            defaultValue="current_interests"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <textarea
            name="content"
            required
            rows={3}
            placeholder="What should Croxane know?"
            className="w-full rounded-lg border border-croxane-border bg-croxane-charcoal px-3 py-2 text-sm text-croxane-white outline-none focus:border-croxane-coral"
          />
          <select
            name="privacyLevel"
            defaultValue="UNCERTAIN"
            className="rounded-lg border border-croxane-border bg-croxane-charcoal px-2 py-1.5 text-xs text-croxane-white"
          >
            {PRIVACY.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={creating}
            className="block rounded-lg bg-croxane-coral px-4 py-2 text-sm font-semibold text-croxane-on-coral disabled:opacity-60"
          >
            {creating ? "Adding…" : "Add"}
          </button>
          {createState && !createState.ok ? (
            <p className="text-sm text-croxane-coral">{createState.error}</p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
