CREATE TABLE IF NOT EXISTS "network_connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requester_profile_id" uuid NOT NULL,
	"recipient_profile_id" uuid NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "network_saves" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"target_profile_id" uuid,
	"target_project_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "network_connections" ADD CONSTRAINT "network_connections_requester_profile_id_profiles_id_fk" FOREIGN KEY ("requester_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "network_connections" ADD CONSTRAINT "network_connections_recipient_profile_id_profiles_id_fk" FOREIGN KEY ("recipient_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "network_saves" ADD CONSTRAINT "network_saves_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "network_saves" ADD CONSTRAINT "network_saves_target_profile_id_profiles_id_fk" FOREIGN KEY ("target_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "network_saves" ADD CONSTRAINT "network_saves_target_project_id_projects_id_fk" FOREIGN KEY ("target_project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_connections_pair_idx" ON "network_connections" USING btree ("requester_profile_id","recipient_profile_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_connections_recipient_status_idx" ON "network_connections" USING btree ("recipient_profile_id","status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_connections_requester_status_idx" ON "network_connections" USING btree ("requester_profile_id","status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "network_saves_profile_idx" ON "network_saves" USING btree ("profile_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_saves_profile_person_idx" ON "network_saves" USING btree ("profile_id","target_profile_id");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "network_saves_profile_project_idx" ON "network_saves" USING btree ("profile_id","target_project_id");
