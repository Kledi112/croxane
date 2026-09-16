CREATE TABLE "ai_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"croxane_id" uuid,
	"task_type" text NOT NULL,
	"model" text NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "croxane_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_croxane_id" uuid NOT NULL,
	"actor_profile_id" uuid NOT NULL,
	"action_type" text NOT NULL,
	"reason" text,
	"target_profile_id" uuid,
	"target_post_id" uuid,
	"requires_approval" boolean DEFAULT true NOT NULL,
	"permission_snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "discovery_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_profile_id" uuid NOT NULL,
	"subject_croxane_id" uuid NOT NULL,
	"target_type" text NOT NULL,
	"target_id" uuid NOT NULL,
	"similarity" text,
	"stage" text DEFAULT 'retrieved' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "persona_embeddings" (
	"persona_id" uuid PRIMARY KEY NOT NULL,
	"embedding" jsonb NOT NULL,
	"model" text NOT NULL,
	"source_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post_embeddings" (
	"post_id" uuid PRIMARY KEY NOT NULL,
	"embedding" jsonb NOT NULL,
	"model" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recommendations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"for_profile_id" uuid NOT NULL,
	"target_profile_id" uuid NOT NULL,
	"post_id" uuid,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"croxane_action_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_croxane_id_croxanes_id_fk" FOREIGN KEY ("croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_actions" ADD CONSTRAINT "croxane_actions_actor_croxane_id_croxanes_id_fk" FOREIGN KEY ("actor_croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_actions" ADD CONSTRAINT "croxane_actions_actor_profile_id_profiles_id_fk" FOREIGN KEY ("actor_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_actions" ADD CONSTRAINT "croxane_actions_target_profile_id_profiles_id_fk" FOREIGN KEY ("target_profile_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_actions" ADD CONSTRAINT "croxane_actions_target_post_id_posts_id_fk" FOREIGN KEY ("target_post_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discovery_candidates" ADD CONSTRAINT "discovery_candidates_subject_profile_id_profiles_id_fk" FOREIGN KEY ("subject_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discovery_candidates" ADD CONSTRAINT "discovery_candidates_subject_croxane_id_croxanes_id_fk" FOREIGN KEY ("subject_croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "persona_embeddings" ADD CONSTRAINT "persona_embeddings_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_embeddings" ADD CONSTRAINT "post_embeddings_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_for_profile_id_profiles_id_fk" FOREIGN KEY ("for_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_target_profile_id_profiles_id_fk" FOREIGN KEY ("target_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_croxane_action_id_croxane_actions_id_fk" FOREIGN KEY ("croxane_action_id") REFERENCES "public"."croxane_actions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_usage_profile_created_idx" ON "ai_usage" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "croxane_actions_actor_idx" ON "croxane_actions" USING btree ("actor_profile_id");--> statement-breakpoint
CREATE INDEX "discovery_candidates_subject_idx" ON "discovery_candidates" USING btree ("subject_profile_id");--> statement-breakpoint
CREATE INDEX "recommendations_for_profile_idx" ON "recommendations" USING btree ("for_profile_id");