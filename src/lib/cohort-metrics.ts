import { count, eq, isNotNull } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  croxanes,
  personas,
  profiles,
  recommendations,
  users,
} from "@db/schema";
import { COHORT_CAP } from "@/lib/invite";

export type CohortMetrics = {
  members: number;
  cap: number;
  awakened: number;
  passports: number;
  pendingRecs: number;
  identityVerified: number;
};

export async function getCohortMetrics(): Promise<CohortMetrics> {
  const [membersRow] = await db.select({ n: count() }).from(users);
  const [awakenedRow] = await db
    .select({ n: count() })
    .from(croxanes)
    .where(eq(croxanes.status, "active"));
  const [passportRow] = await db.select({ n: count() }).from(personas);
  const [pendingRow] = await db
    .select({ n: count() })
    .from(recommendations)
    .where(eq(recommendations.status, "pending"));
  const [verifiedRow] = await db
    .select({ n: count() })
    .from(profiles)
    .where(isNotNull(profiles.identityVerifiedAt));

  return {
    members: Number(membersRow?.n ?? 0),
    cap: COHORT_CAP,
    awakened: Number(awakenedRow?.n ?? 0),
    passports: Number(passportRow?.n ?? 0),
    pendingRecs: Number(pendingRow?.n ?? 0),
    identityVerified: Number(verifiedRow?.n ?? 0),
  };
}
