CREATE TABLE "persona_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"persona_id" uuid NOT NULL,
	"category" text NOT NULL,
	"content" text NOT NULL,
	"status" text,
	"importance" integer,
	"confidence" integer,
	"privacy_level" text DEFAULT 'UNCERTAIN' NOT NULL,
	"social_relevance" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"croxane_id" uuid NOT NULL,
	"source_ai" text NOT NULL,
	"raw_import" text NOT NULL,
	"passport_version" text DEFAULT '1' NOT NULL,
	"portrait_spec" jsonb,
	"awakened_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "personas_croxane_id_unique" UNIQUE("croxane_id")
);
--> statement-breakpoint
ALTER TABLE "persona_items" ADD CONSTRAINT "persona_items_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "personas" ADD CONSTRAINT "personas_croxane_id_croxanes_id_fk" FOREIGN KEY ("croxane_id") REFERENCES "public"."croxanes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "persona_items_persona_category_idx" ON "persona_items" USING btree ("persona_id","category");--> statement-breakpoint
CREATE INDEX "persona_items_persona_privacy_idx" ON "persona_items" USING btree ("persona_id","privacy_level");