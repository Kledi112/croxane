import { and, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { blocks } from "@db/schema";

export async function isBlockedPair(aProfileId: string, bProfileId: string) {
  const [row] = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      or(
        and(
          eq(blocks.blockerProfileId, aProfileId),
          eq(blocks.blockedProfileId, bProfileId),
        ),
        and(
          eq(blocks.blockerProfileId, bProfileId),
          eq(blocks.blockedProfileId, aProfileId),
        ),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function getBlockedIdsForViewer(viewerProfileId: string) {
  const rows = await db
    .select({
      blockerProfileId: blocks.blockerProfileId,
      blockedProfileId: blocks.blockedProfileId,
    })
    .from(blocks)
    .where(
      or(
        eq(blocks.blockerProfileId, viewerProfileId),
        eq(blocks.blockedProfileId, viewerProfileId),
      ),
    );

  const ids = new Set<string>();
  for (const row of rows) {
    if (row.blockerProfileId === viewerProfileId) {
      ids.add(row.blockedProfileId);
    } else {
      ids.add(row.blockerProfileId);
    }
  }
  return ids;
}

export async function viewerHasBlocked(
  viewerProfileId: string,
  targetProfileId: string,
) {
  const [row] = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      and(
        eq(blocks.blockerProfileId, viewerProfileId),
        eq(blocks.blockedProfileId, targetProfileId),
      ),
    )
    .limit(1);
  return Boolean(row);
}
