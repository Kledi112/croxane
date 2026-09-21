import { and, desc, eq, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  networkConnections,
  networkSaves,
  profiles,
  projects,
} from "@db/schema";

export type NetworkPersonCard = {
  profileId: string;
  username: string;
  displayName: string;
  headline: string | null;
  findMeFor: string | null;
  connectedAt: Date | null;
  pendingIncoming?: boolean;
  connectionId?: string;
};

export async function getConnectionState(
  viewerProfileId: string,
  targetProfileId: string,
): Promise<"none" | "pending_out" | "pending_in" | "connected"> {
  const [row] = await db
    .select()
    .from(networkConnections)
    .where(
      or(
        and(
          eq(networkConnections.requesterProfileId, viewerProfileId),
          eq(networkConnections.recipientProfileId, targetProfileId),
        ),
        and(
          eq(networkConnections.requesterProfileId, targetProfileId),
          eq(networkConnections.recipientProfileId, viewerProfileId),
        ),
      ),
    )
    .limit(1);

  if (!row) return "none";
  if (row.status === "accepted") return "connected";
  if (row.requesterProfileId === viewerProfileId) return "pending_out";
  return "pending_in";
}

export async function isPersonSaved(
  viewerProfileId: string,
  targetProfileId: string,
) {
  const [row] = await db
    .select({ id: networkSaves.id })
    .from(networkSaves)
    .where(
      and(
        eq(networkSaves.profileId, viewerProfileId),
        eq(networkSaves.targetProfileId, targetProfileId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function listConnectedPeople(
  profileId: string,
): Promise<NetworkPersonCard[]> {
  const rows = await db
    .select()
    .from(networkConnections)
    .where(
      and(
        eq(networkConnections.status, "accepted"),
        or(
          eq(networkConnections.requesterProfileId, profileId),
          eq(networkConnections.recipientProfileId, profileId),
        ),
      ),
    )
    .orderBy(desc(networkConnections.resolvedAt));

  const otherIds = rows.map((r) =>
    r.requesterProfileId === profileId
      ? r.recipientProfileId
      : r.requesterProfileId,
  );
  if (otherIds.length === 0) return [];

  const people = await db
    .select({
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      headline: profiles.headline,
      findMeFor: profiles.findMeFor,
    })
    .from(profiles)
    .where(inArray(profiles.id, otherIds));

  const byId = new Map(people.map((p) => [p.id, p]));

  return rows.flatMap((r) => {
    const otherId =
      r.requesterProfileId === profileId
        ? r.recipientProfileId
        : r.requesterProfileId;
    const p = byId.get(otherId);
    if (!p) return [];
    return [
      {
        profileId: p.id,
        username: p.username,
        displayName: p.displayName,
        headline: p.headline,
        findMeFor: p.findMeFor,
        connectedAt: r.resolvedAt ?? r.createdAt,
        connectionId: r.id,
      },
    ];
  });
}

export async function listIncomingRequests(
  profileId: string,
): Promise<NetworkPersonCard[]> {
  const rows = await db
    .select({
      connectionId: networkConnections.id,
      createdAt: networkConnections.createdAt,
      otherId: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      headline: profiles.headline,
      findMeFor: profiles.findMeFor,
    })
    .from(networkConnections)
    .innerJoin(
      profiles,
      eq(profiles.id, networkConnections.requesterProfileId),
    )
    .where(
      and(
        eq(networkConnections.recipientProfileId, profileId),
        eq(networkConnections.status, "pending"),
      ),
    )
    .orderBy(desc(networkConnections.createdAt));

  return rows.map((r) => ({
    profileId: r.otherId,
    username: r.username,
    displayName: r.displayName,
    headline: r.headline,
    findMeFor: r.findMeFor,
    connectedAt: r.createdAt,
    pendingIncoming: true,
    connectionId: r.connectionId,
  }));
}

export async function listSavedPeople(
  profileId: string,
): Promise<NetworkPersonCard[]> {
  const rows = await db
    .select({
      otherId: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      headline: profiles.headline,
      findMeFor: profiles.findMeFor,
      createdAt: networkSaves.createdAt,
    })
    .from(networkSaves)
    .innerJoin(profiles, eq(profiles.id, networkSaves.targetProfileId))
    .where(eq(networkSaves.profileId, profileId))
    .orderBy(desc(networkSaves.createdAt));

  return rows.map((r) => ({
    profileId: r.otherId,
    username: r.username,
    displayName: r.displayName,
    headline: r.headline,
    findMeFor: r.findMeFor,
    connectedAt: r.createdAt,
  }));
}

export async function listSavedProjects(profileId: string) {
  return db
    .select({
      projectId: projects.id,
      title: projects.title,
      status: projects.status,
      description: projects.description,
      lookingFor: projects.lookingFor,
      ownerUsername: profiles.username,
      ownerDisplayName: profiles.displayName,
      savedAt: networkSaves.createdAt,
    })
    .from(networkSaves)
    .innerJoin(projects, eq(projects.id, networkSaves.targetProjectId))
    .innerJoin(profiles, eq(profiles.id, projects.profileId))
    .where(eq(networkSaves.profileId, profileId))
    .orderBy(desc(networkSaves.createdAt));
}
