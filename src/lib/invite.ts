import { count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles, users } from "@db/schema";

export const COHORT_CAP = Number(process.env.CROXANE_COHORT_CAP || "100");

export async function userCount() {
  const [row] = await db.select({ n: count() }).from(users);
  return Number(row?.n ?? 0);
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
