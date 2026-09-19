/**
 * Cohort bootstrap — invite codes + optional real passport imports.
 *
 * Does NOT invent demo users. Passports are imported only when you fill
 * docs/samples/builder_cohort.json (copy from builder_cohort.example.json).
 *
 * Usage:
 *   npx tsx scripts/seed-cohort.ts --username yourhandle --codes 25
 *   npx tsx scripts/seed-cohort.ts --username yourhandle --import
 */
import path from "node:path";
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: path.resolve(process.cwd(), ".env.local"), override: true });
config({ path: path.resolve(process.cwd(), ".env"), override: false });

async function main() {
  const args = process.argv.slice(2);
  const username = argValue(args, "--username");
  const codeCount = Number(argValue(args, "--codes") || "25");
  const shouldImport = args.includes("--import");

  if (!username) {
    console.error("Pass --username of an existing member who will issue invites.");
    process.exit(1);
  }

  const { db } = await import("../src/lib/db");
  const { profiles, croxanes, personas, personaItems } = await import("../db/schema");
  const { issueInviteCode } = await import("../src/lib/invite");
  const { normalizeItemsForInsert, parsePassportPaste } = await import(
    "../src/lib/persona/parse"
  );
  const { embedPersona } = await import("../src/lib/ai/embeddings");

  const [issuer] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.username, username.toLowerCase()))
    .limit(1);

  if (!issuer) {
    console.error(`No profile @${username}. Create that account first.`);
    process.exit(1);
  }

  const codes: string[] = [];
  for (let i = 0; i < codeCount; i += 1) {
    const row = await issueInviteCode(issuer.id, 1);
    codes.push(row.code);
  }

  console.log(`Issued ${codes.length} invite codes for @${issuer.username}:`);
  for (const code of codes) {
    console.log(`  /signup?from=${issuer.username}&code=${code}`);
  }

  if (!shouldImport) {
    console.log(
      "\nTo import real builder passports, copy docs/samples/builder_cohort.example.json → builder_cohort.json and re-run with --import.",
    );
    return;
  }

  const file = path.resolve(
    process.cwd(),
    "docs/samples/builder_cohort.json",
  );
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch {
    console.error(`Missing ${file}. Copy the example file and add real passports.`);
    process.exit(1);
  }

  const parsed = JSON.parse(raw) as {
    builders?: Array<{ username: string; passport: string }>;
  };
  const builders = parsed.builders ?? [];
  if (builders.length === 0) {
    console.log("builder_cohort.json has no builders. Nothing imported.");
    return;
  }

  for (const builder of builders) {
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.username, builder.username.toLowerCase()))
      .limit(1);
    if (!profile) {
      console.warn(`Skip @${builder.username}: account does not exist yet.`);
      continue;
    }
    const [croxane] = await db
      .select()
      .from(croxanes)
      .where(eq(croxanes.profileId, profile.id))
      .limit(1);
    if (!croxane) continue;

    const passport = parsePassportPaste(builder.passport);
    if (!passport.ok) {
      console.warn(`Skip @${builder.username}: ${passport.error}`);
      continue;
    }

    const rows = normalizeItemsForInsert(
      passport.passport.items,
      passport.passport.discoveries,
      passport.passport.seeking,
      passport.passport.offering,
    );

    const [existing] = await db
      .select()
      .from(personas)
      .where(eq(personas.croxaneId, croxane.id))
      .limit(1);

    let personaId = existing?.id;
    if (existing) {
      await db.delete(personaItems).where(eq(personaItems.personaId, existing.id));
      await db
        .update(personas)
        .set({
          rawImport: builder.passport,
          sourceAi: passport.passport.source_ai || "Other",
          updatedAt: new Date(),
        })
        .where(eq(personas.id, existing.id));
    } else {
      const [created] = await db
        .insert(personas)
        .values({
          croxaneId: croxane.id,
          sourceAi: passport.passport.source_ai || "Other",
          rawImport: builder.passport,
        })
        .returning();
      personaId = created?.id;
    }

    if (personaId && rows.length) {
      await db.insert(personaItems).values(
        rows.map((row) => ({
          personaId,
          category: row.category,
          content: row.content,
          status: row.status,
          importance: row.importance,
          confidence: row.confidence,
          privacyLevel: row.privacyLevel,
          socialRelevance: row.socialRelevance,
          sortOrder: row.sortOrder,
        })),
      );
      await embedPersona(personaId);
    }

    await db
      .update(croxanes)
      .set({ status: "active" })
      .where(eq(croxanes.id, croxane.id));

    console.log(`Imported passport for @${builder.username}`);
  }
}

function argValue(args: string[], flag: string) {
  const idx = args.indexOf(flag);
  if (idx < 0) return undefined;
  return args[idx + 1];
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
