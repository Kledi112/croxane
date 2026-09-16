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
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { email, password, username, displayName } = parsed.data;
  const normalizedEmail = email.toLowerCase();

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

    const [profile] = await db
      .insert(profiles)
      .values({
        userId: user.id,
        username,
        displayName,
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
  } catch {
    return { ok: false, error: "Could not create account. Please try again." };
  }

  try {
    await signIn("credentials", {
      email: normalizedEmail,
      password,
      redirectTo: "/welcome",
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
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirectTo: "/home",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { ok: false, error: "Invalid email or password" };
    }
    throw error;
  }

  return { ok: true };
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
