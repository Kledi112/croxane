import { SettingsShell } from "@/components/settings/SettingsShell";
import { parseSettingsSection } from "@/components/settings/sections";
import { requireActor } from "@/lib/session";
import { listMcpApiKeys } from "@/lib/mcp/api-keys";

type SettingsPageProps = {
  searchParams: Promise<{ section?: string }>;
};

export default async function SettingsPage({ searchParams }: SettingsPageProps) {
  const actor = await requireActor();
  const params = await searchParams;
  const hasSection = Boolean(params.section);
  const section = parseSettingsSection(params.section);
  const deferred =
    actor.croxane.status !== "active" &&
    Boolean(actor.profile.onboardingDeferredAt);

  const mcpKeys = await listMcpApiKeys(actor.profile.id);

  return (
    <SettingsShell
      section={section}
      username={actor.profile.username}
      displayName={actor.profile.displayName}
      deferred={deferred}
      listOnly={!hasSection}
      mcpKeys={mcpKeys}
    />
  );
}
