import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { profiles, croxanes, type Profile, type Croxane } from "@db/schema";

export type ActorContext = {
  userId: string;
  profile: Profile;
  croxane: Croxane;
};

export async function requireActor(): Promise<ActorContext> {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, session.user.id))
    .limit(1);

  if (!profile) {
    redirect("/login");
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profile.id))
    .limit(1);

  if (!croxane) {
    redirect("/login");
  }

  return {
    userId: session.user.id,
    profile,
    croxane,
  };
}

export async function getOptionalActor(): Promise<ActorContext | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, session.user.id))
    .limit(1);

  if (!profile) {
    return null;
  }

  const [croxane] = await db
    .select()
    .from(croxanes)
    .where(eq(croxanes.profileId, profile.id))
    .limit(1);

  if (!croxane) {
    return null;
  }

  return {
    userId: session.user.id,
    profile,
    croxane,
  };
}
