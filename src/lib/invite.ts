import { count, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { inviteCodes, profiles, users } from "@db/schema";
import { randomBytes } from "node:crypto";

export const COHORT_CAP = Number(process.env.CROXANE_COHORT_CAP || "100");

export function isInviteOnly() {
  const raw = (process.env.CROXANE_INVITE_ONLY || "").trim().toLowerCase();
  if (raw === "false" || raw === "0" || raw === "off") return false;
  if (raw === "true" || raw === "1" || raw === "on") return true;
  // Local default: open. Production should set CROXANE_INVITE_ONLY=true.
  return process.env.NODE_ENV === "production";
}

export async function userCount() {
  const [row] = await db.select({ n: count() }).from(users);
  return Number(row?.n ?? 0);
}

export function generateInviteCode() {
  return randomBytes(6).toString("hex").slice(0, 10);
}

export async function issueInviteCode(createdByProfileId: string, maxUses = 1) {
  const [row] = await db
    .insert(inviteCodes)
    .values({
      code: generateInviteCode(),
      createdByProfileId,
      maxUses,
      note: "member-invite",
    })
    .returning();
  return row!;
}

export async function redeemInviteCode(code: string) {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;

  const [row] = await db
    .select()
    .from(inviteCodes)
    .where(eq(inviteCodes.code, normalized))
    .limit(1);

  if (!row) return null;
  if (row.useCount >= row.maxUses) return null;
  return row;
}

export async function markInviteUsed(codeId: string) {
  await db
    .update(inviteCodes)
    .set({ useCount: sql`${inviteCodes.useCount} + 1` })
    .where(eq(inviteCodes.id, codeId));
}

export async function findInviterByUsername(username: string) {
  const normalized = username.trim().toLowerCase();
  if (!normalized) return null;
  const [row] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, normalized))
    .limit(1);
  return row ?? null;
}

export function operatorUsernames() {
  return (process.env.CROXANE_OPERATOR_USERNAMES || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isOperatorUsername(username: string) {
  const ops = operatorUsernames();
  return ops.includes(username.toLowerCase());
}
