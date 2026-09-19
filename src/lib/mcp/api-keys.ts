import { createHash, randomBytes } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { mcpApiKeys, profiles, type McpApiKey, type Profile } from "@db/schema";

const DEFAULT_SCOPES = ["search", "write:propose"] as const;

function hashToken(secret: string): string {
  return createHash("sha256").update(secret, "utf8").digest("hex");
}

function generateSecret(): { secret: string; prefix: string } {
  const raw = randomBytes(32).toString("base64url");
  const secret = `crx_${raw}`;
  const prefix = secret.slice(0, 12);
  return { secret, prefix };
}

export type CreatedMcpApiKey = {
  id: string;
  name: string;
  tokenPrefix: string;
  secret: string;
  scopes: string[];
};

export async function createMcpApiKey(
  profileId: string,
  name: string,
): Promise<CreatedMcpApiKey> {
  const trimmed = name.trim().slice(0, 80) || "Cursor";
  const { secret, prefix } = generateSecret();
  const scopes = [...DEFAULT_SCOPES];

  const [row] = await db
    .insert(mcpApiKeys)
    .values({
      profileId,
      name: trimmed,
      tokenPrefix: prefix,
      tokenHash: hashToken(secret),
      scopes,
    })
    .returning();

  if (!row) {
    throw new Error("Failed to create MCP API key");
  }

  return {
    id: row.id,
    name: row.name,
    tokenPrefix: row.tokenPrefix,
    secret,
    scopes,
  };
}

export type VerifiedMcpApiKey = {
  key: McpApiKey;
  profile: Profile;
  scopes: string[];
};

export async function verifyMcpApiKey(
  bearerToken: string,
): Promise<VerifiedMcpApiKey | null> {
  const secret = bearerToken.trim();
  if (!secret.startsWith("crx_")) return null;

  const tokenHash = hashToken(secret);
  const [row] = await db
    .select()
    .from(mcpApiKeys)
    .where(
      and(eq(mcpApiKeys.tokenHash, tokenHash), isNull(mcpApiKeys.revokedAt)),
    )
    .limit(1);

  if (!row) return null;

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, row.profileId))
    .limit(1);

  if (!profile) return null;

  await db
    .update(mcpApiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(mcpApiKeys.id, row.id));

  return {
    key: row,
    profile,
    scopes: row.scopes ?? [...DEFAULT_SCOPES],
  };
}

export async function listMcpApiKeys(profileId: string) {
  return db
    .select({
      id: mcpApiKeys.id,
      name: mcpApiKeys.name,
      tokenPrefix: mcpApiKeys.tokenPrefix,
      scopes: mcpApiKeys.scopes,
      lastUsedAt: mcpApiKeys.lastUsedAt,
      revokedAt: mcpApiKeys.revokedAt,
      createdAt: mcpApiKeys.createdAt,
    })
    .from(mcpApiKeys)
    .where(eq(mcpApiKeys.profileId, profileId))
    .orderBy(desc(mcpApiKeys.createdAt));
}

export async function revokeMcpApiKey(
  profileId: string,
  keyId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const [row] = await db
    .select()
    .from(mcpApiKeys)
    .where(eq(mcpApiKeys.id, keyId))
    .limit(1);

  if (!row || row.profileId !== profileId) {
    return { ok: false, error: "Key not found" };
  }
  if (row.revokedAt) {
    return { ok: false, error: "Key already revoked" };
  }

  await db
    .update(mcpApiKeys)
    .set({ revokedAt: new Date() })
    .where(eq(mcpApiKeys.id, keyId));

  return { ok: true };
}
