CREATE TYPE "public"."media_purpose" AS ENUM('hero-slide-image', 'hero-slide-video', 'weekly-run-banner', 'weekly-run-map', 'gallery-photo', 'gallery-video');--> statement-breakpoint
CREATE TYPE "public"."media_upload_status" AS ENUM('pending-upload', 'ready', 'failed');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin', 'member');--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"purpose" "media_purpose" NOT NULL,
	"status" "media_upload_status" DEFAULT 'pending-upload' NOT NULL,
	"original_file_name" text NOT NULL,
	"content_type" text NOT NULL,
	"declared_size_in_bytes" bigint NOT NULL,
	"original_storage_key" text,
	"public_storage_key" text,
	"width_in_pixels" integer,
	"height_in_pixels" integer,
	"uploaded_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	CONSTRAINT "media_assets_original_storage_key_unique" UNIQUE("original_storage_key"),
	CONSTRAINT "media_assets_public_storage_key_unique" UNIQUE("public_storage_key")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_user_id_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_assets_purpose_created_at_index" ON "media_assets" USING btree ("purpose","created_at");