-- Identity pivot: drop social feed / messaging / A2A / credits; add projects + freshness

-- Drop dependent tables first
DROP TABLE IF EXISTS "dm_messages" CASCADE;
DROP TABLE IF EXISTS "dm_threads" CASCADE;
DROP TABLE IF EXISTS "intro_messages" CASCADE;
DROP TABLE IF EXISTS "intro_threads" CASCADE;
DROP TABLE IF EXISTS "croxane_meetings" CASCADE;
DROP TABLE IF EXISTS "credit_ledger" CASCADE;
DROP TABLE IF EXISTS "credit_wallets" CASCADE;
DROP TABLE IF EXISTS "post_embeddings" CASCADE;
DROP TABLE IF EXISTS "replies" CASCADE;
DROP TABLE IF EXISTS "reactions" CASCADE;
DROP TABLE IF EXISTS "reposts" CASCADE;
DROP TABLE IF EXISTS "croxane_actions" CASCADE;
DROP TABLE IF EXISTS "connections" CASCADE;
DROP TABLE IF EXISTS "posts" CASCADE;

-- Reshape notifications (drop post/reply FKs)
ALTER TABLE "notifications" DROP COLUMN IF EXISTS "post_id";
ALTER TABLE "notifications" DROP COLUMN IF EXISTS "reply_id";
ALTER TABLE "notifications" ALTER COLUMN "actor_profile_id" DROP NOT NULL;

-- Reshape recommendations
ALTER TABLE "recommendations" DROP COLUMN IF EXISTS "post_id";
ALTER TABLE "recommendations" DROP COLUMN IF EXISTS "croxane_action_id";
ALTER TABLE "recommendations" ADD COLUMN IF NOT EXISTS "query" text;

-- Profiles: remove E2EE, add identity fields
ALTER TABLE "profiles" DROP COLUMN IF EXISTS "e2ee_public_key_jwk";
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "croxane_id" text;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "headline" text;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "find_me_for" text;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "location" text;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "identity_verified_at" timestamp with time zone;
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone DEFAULT now() NOT NULL;

-- Backfill croxane_id for existing rows
UPDATE "profiles"
SET "croxane_id" = 'crx_' || replace(substr(id::text, 1, 12), '-', '')
WHERE "croxane_id" IS NULL;

ALTER TABLE "profiles" ALTER COLUMN "croxane_id" SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "profiles_croxane_id_idx" ON "profiles" ("croxane_id");

-- Persona item freshness
ALTER TABLE "persona_items" ADD COLUMN IF NOT EXISTS "verified_at" timestamp with time zone;

-- Projects (first-class)
CREATE TABLE IF NOT EXISTS "projects" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "profile_id" uuid NOT NULL REFERENCES "profiles"("id") ON DELETE cascade,
  "title" text NOT NULL,
  "type" text DEFAULT 'project' NOT NULL,
  "status" text DEFAULT 'building' NOT NULL,
  "description" text,
  "topics" jsonb DEFAULT '[]'::jsonb,
  "looking_for" text,
  "privacy_level" text DEFAULT 'PUBLIC_SAFE' NOT NULL,
  "started_at" timestamp with time zone,
  "verified_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "projects_profile_idx" ON "projects" ("profile_id");
CREATE INDEX IF NOT EXISTS "projects_privacy_idx" ON "projects" ("privacy_level");

-- Migrate project persona_items into projects where possible
INSERT INTO "projects" (
  "profile_id",
  "title",
  "description",
  "privacy_level",
  "created_at",
  "updated_at",
  "verified_at"
)
SELECT
  c.profile_id,
  LEFT(pi.content, 120),
  pi.content,
  pi.privacy_level,
  pi.created_at,
  pi.updated_at,
  pi.updated_at
FROM "persona_items" pi
JOIN "personas" p ON p.id = pi.persona_id
JOIN "croxanes" c ON c.id = p.croxane_id
WHERE pi.category = 'projects'
ON CONFLICT DO NOTHING;
