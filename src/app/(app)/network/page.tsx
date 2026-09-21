import Link from "next/link";
import { requireActor } from "@/lib/session";
import {
  listConnectedPeople,
  listIncomingRequests,
  listSavedPeople,
  listSavedProjects,
} from "@/lib/network";
import { NetworkActions } from "@/components/network/NetworkActions";

type Props = {
  searchParams: Promise<{ tab?: string; q?: string }>;
};

export default async function NetworkPage({ searchParams }: Props) {
  const actor = await requireActor();
  const params = await searchParams;
  const tab = params.tab === "saved" ? "saved" : "connected";
  const q = (params.q ?? "").trim().toLowerCase();

  const [connected, incoming, savedPeople, savedProjects] = await Promise.all([
    listConnectedPeople(actor.profile.id),
    listIncomingRequests(actor.profile.id),
    listSavedPeople(actor.profile.id),
    listSavedProjects(actor.profile.id),
  ]);

  const filterPerson = <T extends { displayName: string; username: string; headline: string | null }>(
    rows: T[],
  ) =>
    q
      ? rows.filter(
          (r) =>
            r.displayName.toLowerCase().includes(q) ||
            r.username.toLowerCase().includes(q) ||
            (r.headline ?? "").toLowerCase().includes(q),
        )
      : rows;

  const connectedFiltered = filterPerson(connected);
  const savedPeopleFiltered = filterPerson(savedPeople);
  const savedProjectsFiltered = q
    ? savedProjects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.ownerUsername.toLowerCase().includes(q),
      )
    : savedProjects;

  return (
    <div>
      <div className="border-b border-croxane-border px-5 py-6">
        <h1 className="font-serif text-3xl tracking-tight text-croxane-white">
          People
        </h1>
        <p className="mt-1 text-sm text-croxane-muted">
          Connections and saves you kept in your orbit.
        </p>
        <form action="/network" className="mt-5">
          <input type="hidden" name="tab" value={tab} />
          <input
            type="search"
            name="q"
            defaultValue={params.q ?? ""}
            placeholder="Search people"
            className="w-full rounded-full border border-croxane-border bg-croxane-card px-4 py-2.5 text-sm text-croxane-white outline-none placeholder:text-croxane-muted focus:border-croxane-orange"
          />
        </form>
        <div className="mt-4 flex gap-2">
          <Link
            href={`/network?tab=connected${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === "connected"
                ? "bg-croxane-ink font-semibold text-croxane-white"
                : "text-croxane-muted hover:text-croxane-white"
            }`}
          >
            Connected
          </Link>
          <Link
            href={`/network?tab=saved${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={`rounded-full px-3 py-1.5 text-sm ${
              tab === "saved"
                ? "bg-croxane-ink font-semibold text-croxane-white"
                : "text-croxane-muted hover:text-croxane-white"
            }`}
          >
            Saved
          </Link>
        </div>
      </div>

      {incoming.length > 0 && tab === "connected" ? (
        <section className="border-b border-croxane-border px-5 py-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-croxane-muted uppercase">
            Wants to connect
          </p>
          <ul className="mt-3 space-y-3">
            {incoming.map((person) => (
              <li
                key={person.profileId}
                className="rounded-2xl border border-croxane-border px-4 py-4"
              >
                <Link
                  href={`/${person.username}`}
                  className="font-semibold text-croxane-white hover:underline"
                >
                  {person.displayName}
                </Link>
                <p className="text-sm text-croxane-muted">
                  {person.headline || `@${person.username}`}
                </p>
                {person.connectionId ? (
                  <NetworkActions
                    mode="incoming"
                    connectionId={person.connectionId}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === "connected" ? (
        <ul className="divide-y divide-croxane-border">
          {connectedFiltered.map((person) => (
            <li key={person.profileId} className="px-5 py-5">
              <Link
                href={`/${person.username}`}
                className="text-base font-semibold text-croxane-white hover:underline"
              >
                {person.displayName}
              </Link>
              <p className="mt-0.5 text-sm text-croxane-muted">
                {person.headline || person.findMeFor || `@${person.username}`}
              </p>
              {person.connectedAt ? (
                <p className="mt-2 text-xs text-croxane-muted">
                  Connected {person.connectedAt.toLocaleDateString()}
                </p>
              ) : null}
              <Link
                href={`/${person.username}`}
                className="mt-2 inline-block text-sm text-croxane-coral hover:underline"
              >
                View Croxane →
              </Link>
            </li>
          ))}
          {connectedFiltered.length === 0 ? (
            <li className="px-5 py-10 text-sm text-croxane-muted">
              No connections yet. Explore Croxane and keep people who matter.
            </li>
          ) : null}
        </ul>
      ) : (
        <div>
          <ul className="divide-y divide-croxane-border">
            {savedPeopleFiltered.map((person) => (
              <li key={person.profileId} className="px-5 py-5">
                <p className="text-[10px] font-semibold tracking-wide text-croxane-muted uppercase">
                  Person
                </p>
                <Link
                  href={`/${person.username}`}
                  className="mt-1 text-base font-semibold text-croxane-white hover:underline"
                >
                  {person.displayName}
                </Link>
                <p className="mt-0.5 text-sm text-croxane-muted">
                  {person.headline || `@${person.username}`}
                </p>
              </li>
            ))}
            {savedProjectsFiltered.map((p) => (
              <li key={p.projectId} className="px-5 py-5">
                <p className="text-[10px] font-semibold tracking-wide text-croxane-muted uppercase">
                  Project
                </p>
                <p className="mt-1 text-base font-semibold text-croxane-white">
                  {p.title}
                </p>
                <p className="mt-0.5 text-sm text-croxane-muted">
                  by{" "}
                  <Link
                    href={`/${p.ownerUsername}`}
                    className="hover:underline"
                  >
                    {p.ownerDisplayName}
                  </Link>
                  {p.status ? ` · ${p.status}` : ""}
                </p>
              </li>
            ))}
          </ul>
          {savedPeopleFiltered.length === 0 &&
          savedProjectsFiltered.length === 0 ? (
            <p className="px-5 py-10 text-sm text-croxane-muted">
              Nothing saved yet. Save people or projects while exploring.
            </p>
          ) : null}
        </div>
      )}
    </div>
  );
}
