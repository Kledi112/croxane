-- Dedupe recommendations: keep interested > pending > other, then newest
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY for_profile_id, target_profile_id
      ORDER BY
        CASE status
          WHEN 'interested' THEN 0
          WHEN 'pending' THEN 1
          ELSE 2
        END,
        created_at DESC
    ) AS rn
  FROM recommendations
)
DELETE FROM recommendations
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
--> statement-breakpoint

-- Normalize intro thread pair order (a < b by uuid text)
UPDATE intro_threads
SET
  profile_a_id = LEAST(profile_a_id, profile_b_id),
  profile_b_id = GREATEST(profile_a_id, profile_b_id)
WHERE profile_a_id > profile_b_id;
--> statement-breakpoint

-- Dedupe intro threads by pair; keep most recently updated
WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY profile_a_id, profile_b_id
      ORDER BY updated_at DESC, created_at DESC
    ) AS rn
  FROM intro_threads
)
DELETE FROM intro_threads
WHERE id IN (SELECT id FROM ranked WHERE rn > 1);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "recommendations_for_target_idx"
  ON "recommendations" ("for_profile_id", "target_profile_id");
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "intro_threads_pair_idx"
  ON "intro_threads" ("profile_a_id", "profile_b_id");
