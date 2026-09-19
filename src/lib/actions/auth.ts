"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { AuthError } from "next-auth";
import { db } from "@/lib/db";
import { users, profiles, croxanes } from "@db/schema";
import { signupSchema, loginSchema } from "@/lib/validation";
import { signIn } from "@/lib/auth";

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function signupAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = signupSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
    displayName: formData.get("displayName"),
    from: formData.get("from") || "",
    inviteCode: formData.get("inviteCode") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { email, password, username, displayName, from, inviteCode } =
    parsed.data;
  const nextRaw = String(formData.get("next") || "").trim();
  const redirectTo = safeInternalPath(nextRaw) || "/welcome";
  const normalizedEmail = email.toLowerCase();

  const {
    COHORT_CAP,
    findInviterByUsername,
    isInviteOnly,
    markInviteUsed,
    redeemInviteCode,
    userCount,
  } = await import("@/lib/invite");

  const existingUsers = await userCount();
  let invitedByProfileId: string | null = null;
  let redeemedCodeId: string | null = null;

  if (existingUsers >= COHORT_CAP) {
    return {
      ok: false,
      error: `This cohort is full (${COHORT_CAP}). Ask for a later invite.`,
    };
  }

  if (isInviteOnly() && existingUsers > 0) {
    const codeRow = inviteCode
      ? await redeemInviteCode(inviteCode)
      : null;
    const inviter = from ? await findInviterByUsername(from) : null;
    if (codeRow) {
      invitedByProfileId = codeRow.createdByProfileId;
      redeemedCodeId = codeRow.id;
    } else if (inviter) {
      invitedByProfileId = inviter.id;
    } else {
      return {
        ok: false,
        error: "Croxane is invite-only. Use an invite link or code.",
      };
    }
  } else if (from) {
    const inviter = await findInviterByUsername(from);
    invitedByProfileId = inviter?.id ?? null;
  }

  const [existingEmail] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existingEmail) {
    return { ok: false, error: "An account with this email already exists" };
  }

  const [existingUsername] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.username, username))
    .limit(1);

  if (existingUsername) {
    return { ok: false, error: "That username is already taken" };
  }

  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const [user] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        passwordHash,
      })
      .returning();

    if (!user) {
      return { ok: false, error: "Could not create account" };
    }

    const croxanePublicId = `crx_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

    const [profile] = await db
      .insert(profiles)
      .values({
        userId: user.id,
        croxaneId: croxanePublicId,
        username,
        displayName,
        invitedByProfileId,
      })
      .returning();

    if (!profile) {
      return { ok: false, error: "Could not create profile" };
    }

    await db.insert(croxanes).values({
      profileId: profile.id,
      handle: `${username}.croxane`,
      autonomyMode: "assisted",
      status: "inactive",
    });

    if (redeemedCodeId) {
      await markInviteUsed(redeemedCodeId);
    }
  } catch {
    return { ok: false, error: "Could not create account. Please try again." };
  }

  try {
    await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirectTo,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        ok: false,
        error: "Account created, but sign-in failed. Please log in.",
      };
    }
    throw error;
  }

  return { ok: true };
}

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  try {
    const callbackRaw = String(formData.get("callbackUrl") || "").trim();
    const redirectTo = safeInternalPath(callbackRaw) || "/home";
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirectTo,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Invalid email or password" };
    }
    throw error;
  }

  return { ok: true };
}

function safeInternalPath(value: string): string | null {
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("://")) return null;
  return value.slice(0, 500);
}

export async function logoutAction() {
  const { signOut } = await import("@/lib/auth");
  await signOut({ redirectTo: "/" });
}

export async function deleteAccountAction(): Promise<void> {
  const { requireActor } = await import("@/lib/session");
  const actor = await requireActor();

  await db.delete(users).where(eq(users.id, actor.userId));

  const { signOut } = await import("@/lib/auth");
  await signOut({ redirectTo: "/" });
}
