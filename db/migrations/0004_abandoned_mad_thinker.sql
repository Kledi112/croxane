CREATE TABLE "croxane_meetings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recommendation_id" uuid NOT NULL,
	"initiator_profile_id" uuid NOT NULL,
	"target_profile_id" uuid NOT NULL,
	"initiator_croxane_id" uuid NOT NULL,
	"target_croxane_id" uuid NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"mutual_interest" boolean,
	"score" text,
	"human_summary" text,
	"collaboration_angles" jsonb,
	"transcript" jsonb,
	"model" text,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "croxane_meetings_recommendation_id_unique" UNIQUE("recommendation_id")
);
--> statement-breakpoint
ALTER TABLE "croxane_meetings" ADD CONSTRAINT "croxane_meetings_recommendation_id_recommendations_id_fk" FOREIGN KEY ("recommendation_id") REFERENCES "public"."recommendations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_meetings" ADD CONSTRAINT "croxane_meetings_initiator_profile_id_profiles_id_fk" FOREIGN KEY ("initiator_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_meetings" ADD CONSTRAINT "croxane_meetings_target_profile_id_profiles_id_fk" FOREIGN KEY ("target_profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_meetings" ADD CONSTRAINT "croxane_meetings_initiator_croxane_id_croxanes_id_fk" FOREIGN KEY ("initiator_croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_meetings" ADD CONSTRAINT "croxane_meetings_target_croxane_id_croxanes_id_fk" FOREIGN KEY ("target_croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "croxane_meetings_initiator_idx" ON "croxane_meetings" USING btree ("initiator_profile_id");--> statement-breakpoint
CREATE INDEX "croxane_meetings_target_idx" ON "croxane_meetings" USING btree ("target_profile_id");