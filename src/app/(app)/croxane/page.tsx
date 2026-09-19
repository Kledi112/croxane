import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PersonaEditor } from "@/components/croxane/PersonaEditor";
import { PutCroxaneToWork } from "@/components/croxane/PutCroxaneToWork";
import { PortraitPanel } from "@/components/croxane/PortraitPanel";
import { CroxaneInterestChips } from "@/components/croxane/CroxaneInterestChips";
import { ActivationChecklist } from "@/components/croxane/ActivationChecklist";
import { IdentityProjectsEditor } from "@/components/croxane/IdentityProjectsEditor";
import { McpProposalsPanel } from "@/components/croxane/McpProposalsPanel";
import { requireActor } from "@/lib/session";
import {
  getPersonaByCroxaneId,
  getPersonaItems,
} from "@/lib/persona/queries";
import {
  getLastDiscoveryEvent,
  getPendingRecommendationCount,
} from "@/lib/recommendations";
import { isOperatorUsername } from "@/lib/invite";
import { listPendingMcpProposals } from "@/lib/actions/mcp-proposals";
import type { PersonaItem } from "@db/schema";
import { db } from "@/lib/db";
import { projects } from "@db/schema";
import { eq, desc } from "drizzle-orm";

function croxaneVoiceLine(input: {
  active: boolean;
  hasPersona: boolean;
  pendingCount: number;
  lastRunAt: Date | null;
  interestSnippet: string | null;
}) {
  if (!input.active) {
    return "Activate me and I’ll look across the network for you.";
  }
  if (!input.hasPersona) {
    return "Import a Persona so I know what you’re working on.";
  }
  if (input.interestSnippet) {
    return `Currently interested in ${input.interestSnippet}.`;
  }
  if (input.pendingCount > 0) {
    return `I've been looking around your network. ${input.pendingCount} ${input.pendingCount === 1 ? "person is" : "people are"} waiting for you.`;
  }
  if (input.lastRunAt) {
    return "I've been looking around your network. Put me to work again when you're ready.";
  }
  return "I've been waiting. Put me to work and I’ll find people worth meeting.";
}

function interestSnippetFromItems(items: PersonaItem[]): string | null {
  const live = new Set(["CURRENT", "EMERGING", "RECURRING"]);
  const interests = items
    .filter(
      (item) =>
        item.category === "current_interests" &&
        live.has(item.status ?? "CURRENT"),
    )
    .slice(0, 3)
    .map((item) => item.content.trim())
    .filter(Boolean);
  if (interests.length === 0) return null;
  if (interests.length === 1) return interests[0]!;
  if (interests.length === 2) return `${interests[0]} and ${interests[1]}`;
  return `${interests[0]}, ${interests[1]} and ${interests[2]}`;
}

export default async function MyCroxanePage() {
  const actor = await requireActor();
  const handle = actor.croxane.handle;
  const persona = await getPersonaByCroxaneId(actor.croxane.id);
  const items = persona ? await getPersonaItems(persona.id) : [];

  const [lastDiscovery, pendingCount, projectRows, pendingMcpProposals] =
    await Promise.all([
    getLastDiscoveryEvent(actor.profile.id),
    getPendingRecommendationCount(actor.profile.id),
    db
      .select()
      .from(projects)
      .where(eq(projects.profileId, actor.profile.id))
      .orderBy(desc(projects.updatedAt)),
    listPendingMcpProposals(actor.profile.id),
  ]);

  const portrait = persona?.portraitSpec as
    | { title?: string; summary?: string; motifs?: string[]; mood?: string }
    | null
    | undefined;

  const active = actor.croxane.status === "active";
  const snippet = interestSnippetFromItems(items);
  const voice = croxaneVoiceLine({
    active,
    hasPersona: Boolean(persona),
    pendingCount,
    lastRunAt: lastDiscovery?.createdAt ?? null,
    interestSnippet: snippet,
  });

  return (
    <>
      <PageHeader title="My Croxane" subtitle={`@${handle}`} />
      {isOperatorUsername(actor.profile.username) ? (
        <p className="border-b border-croxane-border px-5 py-3 text-sm">
          <Link href="/cohort" className="text-croxane-coral hover:underline">
            Cohort metrics →
          </Link>
        </p>
      ) : null}

      <ActivationChecklist
        croxane={actor.croxane}
        persona={persona}
        profileId={actor.profile.id}
      />

      <McpProposalsPanel proposals={pendingMcpProposals} />

      <IdentityProjectsEditor
        headline={actor.profile.headline}
        findMeFor={actor.profile.findMeFor}
        location={actor.profile.location}
        identityVerifiedAt={actor.profile.identityVerifiedAt}
        projects={projectRows}
      />

      <section className="border-b border-croxane-border px-5 py-8">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
              active
                ? "bg-croxane-coral/20 text-croxane-coral"
                : "bg-croxane-ink text-croxane-muted"
            }`}
          >
            {active ? "Active" : "Inactive"}
          </span>
          <span className="text-xs text-croxane-muted">
            AI representative of {actor.profile.displayName}
          </span>
        </div>

        <h2 className="mt-4 font-display text-2xl font-semibold text-croxane-white">
          {actor.profile.displayName}&apos;s Croxane
        </h2>
        <p className="mt-1 text-sm text-croxane-muted">@{handle}</p>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-croxane-muted">
          {voice}
        </p>

        <div className="mt-6">
          <PutCroxaneToWork
            croxaneActive={active}
            hasPersona={Boolean(persona)}
          />
        </div>

        <div className="mt-4">
          <Link
            href="/croxane/ask"
            className="inline-flex rounded-xl border border-croxane-border px-4 py-2 text-sm text-croxane-white transition-colors hover:border-croxane-coral"
          >
            Ask my Croxane
          </Link>
        </div>
      </section>

      <CroxaneInterestChips items={items} />

      {pendingCount > 0 ? (
        <section className="border-b border-croxane-border px-5 py-5">
          <h2 className="text-sm font-medium text-croxane-white">Results</h2>
          <p className="mt-1 text-sm text-croxane-muted">
            Why-matches live on Home — not duplicated here.
          </p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <Link href="/search" className="text-croxane-coral hover:underline">
              {pendingCount} {pendingCount === 1 ? "person" : "people"} for you →
            </Link>
          </div>
        </section>
      ) : null}

      {portrait?.title ||
      portrait?.summary ||
      persona?.portraitImageUrl ? (
        <section className="border-b border-croxane-border px-5 py-6">
          <PortraitPanel
            title={portrait?.title}
            summary={portrait?.summary}
            motifs={portrait?.motifs}
            mood={portrait?.mood}
            imageUrl={persona?.portraitImageUrl}
            showGenerate={Boolean(persona)}
          />
        </section>
      ) : null}

      {persona ? (
        <details className="border-b border-croxane-border px-5 py-6">
          <summary className="cursor-pointer text-sm font-medium text-croxane-muted">
            Persona details
          </summary>
          <p className="mt-2 text-sm text-croxane-muted">
            What your Croxane uses under the hood.{" "}
            <Link href="/onboarding" className="text-croxane-coral hover:underline">
              Re-import Persona
            </Link>
          </p>
          <div className="mt-4">
            <PersonaEditor items={items} />
          </div>
        </details>
      ) : (
        <EmptyState
          title="No Persona yet"
          description="Complete onboarding to awaken your Croxane."
        />
      )}
    </>
  );
}
