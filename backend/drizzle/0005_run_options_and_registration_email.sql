CREATE TYPE "public"."run_distance_unit" AS ENUM('k', 'meter');--> statement-breakpoint
CREATE TABLE "run_distance_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"amount" numeric(7, 2) NOT NULL,
	"unit" "run_distance_unit" NOT NULL,
	"label" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "run_distance_options_label_unique" UNIQUE("label")
);
--> statement-breakpoint
CREATE TABLE "run_pace_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "run_pace_options_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "registrations" ADD COLUMN "email" text;--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_run_id_email_unique_index" ON "registrations" USING btree ("run_id","email") WHERE "registrations"."email" is not null;--> statement-breakpoint
-- Offer what existing runs already use, so the dashboard starts with the options people know.
INSERT INTO "run_pace_options" ("name")
SELECT DISTINCT trim("pace_name") FROM "runs", unnest("pace_groups") AS "pace_name"
WHERE trim("pace_name") <> ''
ON CONFLICT ("name") DO NOTHING;--> statement-breakpoint
INSERT INTO "run_distance_options" ("amount", "unit", "label")
SELECT DISTINCT ("matched_distance"[1])::numeric, 'k'::"run_distance_unit", trim_scale(("matched_distance"[1])::numeric)::text || 'K'
FROM "runs", unnest("distance_options") AS "distance_text",
LATERAL regexp_match("distance_text", '^\s*(\d{1,4}(?:\.\d{1,2})?)\s*[kK]\s*$') AS "matched_distance"
WHERE "matched_distance" IS NOT NULL
ON CONFLICT ("label") DO NOTHING;
