-- Search tokens: daily AI search allowance (web + MCP search_people)
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "search_tokens" integer DEFAULT 20 NOT NULL;
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN IF NOT EXISTS "search_tokens_refreshed_on" date;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "search_token_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"delta" integer NOT NULL,
	"reason" text NOT NULL,
	"balance_after" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "search_token_ledger" ADD CONSTRAINT "search_token_ledger_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "search_token_ledger_profile_created_idx" ON "search_token_ledger" USING btree ("profile_id","created_at");
