import { SettingsShell } from "@/components/settings/SettingsShell";
import { parseSettingsSection } from "@/components/settings/sections";
import { requireActor } from "@/lib/session";
import { listMcpApiKeys } from "@/lib/mcp/api-keys";
import { ensureSearchTokens } from "@/lib/search-tokens";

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

  const [mcpKeys, tokenState] = await Promise.all([
    listMcpApiKeys(actor.profile.id),
    ensureSearchTokens(actor.profile.id),
  ]);

  return (
    <SettingsShell
      section={section}
      username={actor.profile.username}
      displayName={actor.profile.displayName}
      deferred={deferred}
      listOnly={!hasSection}
      mcpKeys={mcpKeys}
      searchTokenBalance={tokenState.balance}
      searchTokenDailyGrant={tokenState.dailyGrant}
    />
  );
}
