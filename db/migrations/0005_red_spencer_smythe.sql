CREATE TABLE "croxane_chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profile_id" uuid NOT NULL,
	"croxane_id" uuid NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intro_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"sender_profile_id" uuid,
	"body" text NOT NULL,
	"kind" text DEFAULT 'human' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intro_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"meeting_id" uuid NOT NULL,
	"profile_a_id" uuid NOT NULL,
	"profile_b_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "intro_threads_meeting_id_unique" UNIQUE("meeting_id")
);
--> statement-breakpoint
ALTER TABLE "croxane_chat_messages" ADD CONSTRAINT "croxane_chat_messages_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "croxane_chat_messages" ADD CONSTRAINT "croxane_chat_messages_croxane_id_croxanes_id_fk" FOREIGN KEY ("croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intro_messages" ADD CONSTRAINT "intro_messages_thread_id_intro_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."intro_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intro_messages" ADD CONSTRAINT "intro_messages_sender_profile_id_profiles_id_fk" FOREIGN KEY ("sender_profile_id") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intro_threads" ADD CONSTRAINT "intro_threads_meeting_id_croxane_meetings_id_fk" FOREIGN KEY ("meeting_id") REFERENCES "public"."croxane_meetings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intro_threads" ADD CONSTRAINT "intro_threads_profile_a_id_profiles_id_fk" FOREIGN KEY ("profile_a_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intro_threads" ADD CONSTRAINT "intro_threads_profile_b_id_profiles_id_fk" FOREIGN KEY ("profile_b_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "croxane_chat_messages_profile_idx" ON "croxane_chat_messages" USING btree ("profile_id","created_at");--> statement-breakpoint
CREATE INDEX "intro_messages_thread_idx" ON "intro_messages" USING btree ("thread_id");--> statement-breakpoint
CREATE INDEX "intro_threads_profile_a_idx" ON "intro_threads" USING btree ("profile_a_id");--> statement-breakpoint
CREATE INDEX "intro_threads_profile_b_idx" ON "intro_threads" USING btree ("profile_b_id");