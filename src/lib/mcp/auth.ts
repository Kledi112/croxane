import type { AuthInfo } from "@modelcontextprotocol/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles, type Profile } from "@db/schema";
import { verifyMcpApiKey } from "@/lib/mcp/api-keys";

export type McpAuthExtra = {
  profileId: string;
  username: string;
  keyId: string;
};

/**
 * Verify per-user MCP API key (Bearer crx_…).
 * Returns undefined when missing/invalid so get_profile can stay public.
 */
export async function verifyMcpBearerToken(
  _req: Request,
  bearerToken?: string,
): Promise<AuthInfo | undefined> {
  if (!bearerToken?.trim()) return undefined;

  const verified = await verifyMcpApiKey(bearerToken);
  if (!verified) return undefined;

  const scopes = verified.scopes.map((s) =>
    s === "search" ? "search:people" : s,
  );

  const extra: McpAuthExtra = {
    profileId: verified.profile.id,
    username: verified.profile.username,
    keyId: verified.key.id,
  };

  return {
    token: bearerToken,
    clientId: verified.profile.username,
    scopes,
    extra,
  };
}

export function hasMcpSearchAuth(authInfo: AuthInfo | undefined): boolean {
  return Boolean(
    authInfo?.scopes?.includes("search:people") ||
      authInfo?.scopes?.includes("search"),
  );
}

export function hasMcpWriteProposeAuth(
  authInfo: AuthInfo | undefined,
): boolean {
  return Boolean(authInfo?.scopes?.includes("write:propose"));
}

export function getMcpAuthExtra(
  authInfo: AuthInfo | undefined,
): McpAuthExtra | null {
  const extra = authInfo?.extra as McpAuthExtra | undefined;
  if (!extra?.profileId || !extra.username) return null;
  return extra;
}

export type McpOwnerResult =
  | { ok: true; profile: Profile }
  | { ok: false; error: string };

/**
 * Resolve the authenticated MCP user from the API key (not env).
 */
export async function resolveMcpOwnerFromAuth(
  authInfo: AuthInfo | undefined,
): Promise<McpOwnerResult> {
  const extra = getMcpAuthExtra(authInfo);
  if (!extra) {
    return {
      ok: false,
      error:
        "Authentication required. Create an MCP API key in Settings → MCP and pass Authorization: Bearer crx_…",
    };
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, extra.profileId))
    .limit(1);

  if (!profile) {
    return { ok: false, error: "Profile for this API key no longer exists." };
  }

  return { ok: true, profile };
}
