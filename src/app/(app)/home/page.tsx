import { and, count, desc, eq, gte, ne, sql } from "drizzle-orm";
import { requireActor } from "@/lib/session";
import {
  getPersonaByCroxaneId,
  getPersonaItems,
} from "@/lib/persona/queries";
import { buildCroxaneSummary, relativeFreshness } from "@/lib/croxane-summary";
import { db } from "@/lib/db";
import {
  croxanes,
  personas,
  profiles,
  projects,
  recommendations,
} from "@db/schema";
import { getCohortMetrics } from "@/lib/cohort-metrics";
import { HomeHero } from "@/components/home/HomeHero";
import {
  ForYouSection,
  HomeFooterQuote,
  NetworkPulse,
  RecentDiscoveries,
  type ForYouCard,
} from "@/components/home/HomeSections";
import type { PortraitSpecInput } from "@/lib/ai/portrait";

function asSpec(raw: unknown): PortraitSpecInput {
  return (raw || {}) as PortraitSpecInput;
}

export default async function HomePage() {
  const actor = await requireActor();
  const persona = await getPersonaByCroxaneId(actor.croxane.id);
  const items = persona ? await getPersonaItems(persona.id) : [];
  const summary = buildCroxaneSummary(items);
  const spec = asSpec(persona?.portraitSpec);
  const active = actor.croxane.status === "active";

  const firstName =
    actor.profile.displayName.trim().split(/\s+/)[0] ||
    actor.profile.username;

  const title = spec.title || "Your Croxane";
  const summaryText =
    spec.summary ||
    summary.doingNow ||
    "Building. Exploring. Connecting what matters.";

  const weekAgo = new Date(Date.now() - 7 * 86_400_000);

  const [
    cohort,
    activeProjectsRow,
    newNeedsRow,
    pendingRecs,
    sampleProjects,
  ] = await Promise.all([
    getCohortMetrics(),
    db
      .select({ n: count() })
      .from(projects)
      .where(ne(projects.status, "archived")),
    db
      .select({ n: count() })
      .from(projects)
      .where(
        and(
          ne(projects.status, "archived"),
          sql`${projects.lookingFor} is not null and length(trim(${projects.lookingFor})) > 0`,
          gte(projects.updatedAt, weekAgo),
        ),
      ),
    db
      .select({
        id: recommendations.id,
        reason: recommendations.reason,
        headline: recommendations.headline,
        targetProfileId: recommendations.targetProfileId,
        username: profiles.username,
        displayName: profiles.displayName,
        findMeFor: profiles.findMeFor,
        portraitImageUrl: personas.portraitImageUrl,
      })
      .from(recommendations)
      .innerJoin(profiles, eq(profiles.id, recommendations.targetProfileId))
      .innerJoin(croxanes, eq(croxanes.profileId, profiles.id))
      .leftJoin(personas, eq(personas.croxaneId, croxanes.id))
      .where(
        and(
          eq(recommendations.forProfileId, actor.profile.id),
          eq(recommendations.status, "pending"),
        ),
      )
      .orderBy(desc(recommendations.createdAt))
      .limit(3),
    db
      .select({
        id: projects.id,
        title: projects.title,
        description: projects.description,
        lookingFor: projects.lookingFor,
        topics: projects.topics,
        username: profiles.username,
        displayName: profiles.displayName,
      })
      .from(projects)
      .innerJoin(profiles, eq(profiles.id, projects.profileId))
      .where(
        and(
          ne(projects.profileId, actor.profile.id),
          eq(projects.privacyLevel, "PUBLIC_SAFE"),
          ne(projects.status, "archived"),
        ),
      )
      .orderBy(desc(projects.updatedAt))
      .limit(2),
  ]);

  const forYou: ForYouCard[] = [];

  for (const rec of pendingRecs) {
    const tags = (rec.findMeFor || "")
      .split(/[,·|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    forYou.push({
      kind: "person",
      href: `/${rec.username}`,
      title: rec.displayName,
      subtitle: rec.headline || rec.reason,
      tags,
      cta: "View profile",
      imageUrl: rec.portraitImageUrl,
    });
  }

  for (const project of sampleProjects) {
    if (forYou.length >= 3) break;
    forYou.push({
      kind: project.lookingFor ? "opportunity" : "project",
      href: `/${project.username}`,
      title: project.title,
      subtitle:
        project.description?.slice(0, 140) ||
        project.lookingFor ||
        `From ${project.displayName}`,
      tags: (project.topics || []).slice(0, 3),
      cta: project.lookingFor ? "View opportunity" : "See details",
    });
  }

  const discoveryItems = items
    .filter((i) => i.category === "discoveries")
    .sort(
      (a, b) =>
        new Date(b.updatedAt ?? b.createdAt).getTime() -
        new Date(a.updatedAt ?? a.createdAt).getTime(),
    )
    .slice(0, 4)
    .map((i) => ({
      id: i.id,
      title: i.content.slice(0, 60),
      description: i.content.slice(0, 120),
      href: "/croxane/about",
      when: relativeFreshness(i.updatedAt ?? i.createdAt),
    }));

  return (
    <div className="px-4 py-6 md:px-8 lg:px-10 xl:px-12">
      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:items-start">
        <div className="min-w-0">
          <HomeHero
            firstName={firstName}
            title={title}
            summary={summaryText}
            imageUrl={persona?.portraitImageUrl ?? null}
            active={active}
          />
          <ForYouSection cards={forYou} />
          <RecentDiscoveries items={discoveryItems} />
          <HomeFooterQuote />
        </div>
        <div className="hidden xl:block">
          <NetworkPulse
            croxanes={cohort.awakened || cohort.members}
            activeProjects={Number(activeProjectsRow[0]?.n ?? 0)}
            newNeeds={Number(newNeedsRow[0]?.n ?? 0)}
            discoveriesForYou={pendingRecs.length + discoveryItems.length}
          />
        </div>
      </div>
    </div>
  );
}
