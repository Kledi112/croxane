import Link from "next/link";
import {
  ChevronRight,
  FolderKanban,
  Heart,
  Lock,
  Pencil,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { ActivationChecklist } from "@/components/croxane/ActivationChecklist";
import { requireActor } from "@/lib/session";
import {
  getPersonaByCroxaneId,
  getPersonaItems,
} from "@/lib/persona/queries";
import { isOperatorUsername } from "@/lib/invite";
import { listPendingMcpProposals } from "@/lib/actions/mcp-proposals";
import { listMcpApiKeys } from "@/lib/mcp/api-keys";
import { db } from "@/lib/db";
import { projects } from "@db/schema";
import { eq, desc } from "drizzle-orm";
import {
  buildCroxaneSummary,
  relativeFreshness,
} from "@/lib/croxane-summary";
import type { PortraitSpecInput } from "@/lib/ai/portrait";
import type { LucideIcon } from "lucide-react";

function asSpec(raw: unknown): PortraitSpecInput {
  return (raw || {}) as PortraitSpecInput;
}

function IdentityRow({
  href,
  icon: Icon,
  title,
  description,
  editable = true,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  editable?: boolean;
}) {
  return (
    <Link
      href={href}
      className="flex items-start gap-4 border-b border-croxane-border px-5 py-4 transition-colors hover:bg-croxane-charcoal/50"
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-croxane-charcoal text-croxane-muted">
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-croxane-white">
          {title}
        </span>
        <span className="mt-0.5 block text-sm leading-relaxed text-croxane-muted">
          {description}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2 pt-1">
        {editable ? (
          <>
            <span className="hidden rounded-full bg-croxane-green-soft px-2.5 py-1 text-[10px] font-semibold text-croxane-green sm:inline">
              Discoverable to AI
            </span>
            <Pencil
              className="h-4 w-4 text-croxane-muted"
              strokeWidth={1.75}
              aria-hidden
            />
          </>
        ) : (
          <ChevronRight
            className="h-5 w-5 text-croxane-muted"
            strokeWidth={1.75}
          />
        )}
      </span>
    </Link>
  );
}

export default async function MyCroxanePage() {
  const actor = await requireActor();
  const persona = await getPersonaByCroxaneId(actor.croxane.id);
  const items = persona ? await getPersonaItems(persona.id) : [];
  const summary = buildCroxaneSummary(items);
  const spec = asSpec(persona?.portraitSpec);

  const [projectRows, pendingMcpProposals, mcpKeys] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(eq(projects.profileId, actor.profile.id))
      .orderBy(desc(projects.updatedAt)),
    listPendingMcpProposals(actor.profile.id),
    listMcpApiKeys(actor.profile.id),
  ]);

  const active = actor.croxane.status === "active";
  const activeProjects = projectRows.filter((p) => p.status !== "archived");
  const topProject = activeProjects[0];
  const doingNow =
    summary.doingNow ||
    (topProject
      ? `${topProject.status === "building" ? "Building" : topProject.status} ${topProject.title}`
      : null);
  const freshness = relativeFreshness(
    persona?.updatedAt ??
      actor.profile.identityVerifiedAt ??
      actor.profile.updatedAt,
  );
  const hasAiKey = mcpKeys.some((k) => !k.revokedAt);
  const title = spec.title || "Your Croxane";
  const quote =
    summary.representation ||
    spec.summary ||
    "Ideas become real when curiosity meets action.";
  const aboutCopy =
    doingNow ||
    actor.profile.bio ||
    "Add what you’re focused on so your Croxane can represent you.";

  const projectMeta = activeProjects.length
    ? activeProjects
        .slice(0, 3)
        .map((p) => p.title)
        .join(", ")
    : "Add what you’re building";

  return (
    <div className="pb-10 md:px-2 lg:px-4">
      <p className="hidden px-5 pt-4 text-right font-serif text-sm italic text-croxane-muted lg:block">
        A living document. You evolve, so does your Croxane.
      </p>

      <div className="croxane-card mx-4 mt-4 overflow-hidden md:mx-6 lg:mx-8">
        <div className="flex flex-col gap-5 p-5 md:flex-row md:items-start md:gap-6 md:p-6">
          <div className="relative mx-auto h-36 w-36 shrink-0 overflow-hidden rounded-full border border-croxane-border bg-croxane-charcoal md:mx-0 md:h-40 md:w-40">
            {persona?.portraitImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={persona.portraitImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-3xl font-semibold text-croxane-muted">
                {(
                  actor.profile.displayName.trim()[0] ||
                  actor.profile.username[0] ||
                  "?"
                ).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <h1 className="font-serif text-3xl text-croxane-white">
                {title}
              </h1>
              {active ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-croxane-green-soft px-2.5 py-1 text-[11px] font-semibold text-croxane-green">
                  <span className="h-1.5 w-1.5 rounded-full bg-croxane-green" />
                  Current
                </span>
              ) : null}
            </div>
            {freshness ? (
              <p className="mt-1 text-xs text-croxane-muted">{freshness}</p>
            ) : null}
            <p className="mt-3 text-sm leading-relaxed text-croxane-muted">
              {aboutCopy}
            </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              <Link
                href="/croxane/about"
                className="inline-flex rounded-xl bg-[#111] px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-[#111]"
              >
                Edit Croxane
              </Link>
              <Link
                href="/croxane/ask"
                className="inline-flex rounded-xl border border-croxane-border px-4 py-2 text-sm font-medium text-croxane-white"
              >
                Ask my Croxane
              </Link>
            </div>
          </div>

          <blockquote className="hidden max-w-[14rem] border-t border-croxane-border pt-4 font-serif text-base leading-snug text-croxane-muted italic lg:block lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
            “{quote}”
          </blockquote>
        </div>
      </div>

      {isOperatorUsername(actor.profile.username) ? (
        <p className="px-5 py-3 text-sm">
          <Link href="/cohort" className="text-croxane-orange hover:underline">
            Cohort metrics →
          </Link>
        </p>
      ) : null}

      {!active || !persona ? (
        <ActivationChecklist
          croxane={actor.croxane}
          persona={persona}
          profileId={actor.profile.id}
        />
      ) : null}

      <nav aria-label="My Croxane identity" className="mt-2">
        <IdentityRow
          href="/croxane/about"
          icon={Target}
          title="Right now"
          description={doingNow || "What you’re focused on this week"}
        />
        <IdentityRow
          href="/croxane/projects"
          icon={FolderKanban}
          title="Projects"
          description={projectMeta}
        />
        <IdentityRow
          href="/croxane/about"
          icon={Heart}
          title="Interests"
          description={
            summary.interestedIn.length
              ? summary.interestedIn.join(", ")
              : "Add what you’re into"
          }
        />
        <IdentityRow
          href="/croxane/about"
          icon={Users}
          title="What I'm looking for"
          description={
            summary.lookingFor.length
              ? summary.lookingFor.join(", ")
              : "Co-founders, collaborators, intros…"
          }
        />
        <IdentityRow
          href="/croxane/about"
          icon={Zap}
          title="What I can help with"
          description={
            summary.canHelpWith.length
              ? summary.canHelpWith.join(", ")
              : actor.profile.findMeFor || "Skills and offers"
          }
        />
        <IdentityRow
          href="/croxane/about"
          icon={Users}
          title="People worth meeting"
          description={
            summary.peopleWorthMeeting.length
              ? summary.peopleWorthMeeting.join(", ")
              : "Builders, researchers, peers…"
          }
        />
        <IdentityRow
          href="/settings?section=account"
          icon={Lock}
          title="Privacy & sharing"
          description="Control what other AIs can discover about you"
          editable={false}
        />
        <IdentityRow
          href="/croxane/updates"
          icon={Pencil}
          title="Updates"
          description={
            pendingMcpProposals.length
              ? `${pendingMcpProposals.length} suggestion${pendingMcpProposals.length === 1 ? "" : "s"} from your AI`
              : "No pending suggestions"
          }
          editable={false}
        />
        <IdentityRow
          href="/croxane/ai"
          icon={Zap}
          title="Connect your AI"
          description={hasAiKey ? "Connected" : "Set up MCP / API keys"}
          editable={false}
        />
      </nav>

      <footer className="mt-10 px-5 pb-4 text-center">
        <p className="font-serif text-sm italic text-croxane-muted">
          A more interesting you leads to a more interesting world.
        </p>
        <div className="mx-auto mt-4 h-px w-16 bg-croxane-border" />
      </footer>
    </div>
  );
}
