CREATE TYPE "public"."registration_status" AS ENUM('registered', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."run_kind" AS ENUM('weekly', 'special');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"full_name" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"instagram_handle" text,
	"distance" text,
	"pace_group" text,
	"is_first_time" boolean DEFAULT false NOT NULL,
	"note" text,
	"status" "registration_status" DEFAULT 'registered' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"kind" "run_kind" DEFAULT 'weekly' NOT NULL,
	"run_date" date NOT NULL,
	"kumpul_time" time NOT NULL,
	"distance_options" text[] DEFAULT '{}' NOT NULL,
	"pace_groups" text[] DEFAULT '{}' NOT NULL,
	"capacity" integer,
	"registration_open" boolean DEFAULT true NOT NULL,
	"meeting_point_name" text NOT NULL,
	"meeting_point_url" text,
	"route_url" text,
	"banner_media_id" uuid,
	"meeting_map_media_id" uuid,
	"route_map_media_id" uuid,
	"description" text,
	"status" "run_status" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp with time zone,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "runs_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_run_id_runs_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_banner_media_id_media_assets_id_fk" FOREIGN KEY ("banner_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_meeting_map_media_id_media_assets_id_fk" FOREIGN KEY ("meeting_map_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_route_map_media_id_media_assets_id_fk" FOREIGN KEY ("route_map_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "registrations_run_id_whatsapp_number_unique_index" ON "registrations" USING btree ("run_id","whatsapp_number");--> statement-breakpoint
CREATE INDEX "registrations_run_id_created_at_index" ON "registrations" USING btree ("run_id","created_at");--> statement-breakpoint
CREATE INDEX "runs_status_run_date_index" ON "runs" USING btree ("status","run_date");