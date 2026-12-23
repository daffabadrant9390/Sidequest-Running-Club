CREATE TYPE "public"."legal_page_kind" AS ENUM('privacy-policy', 'terms-and-conditions');--> statement-breakpoint
CREATE TABLE "legal_page_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"page_kind" "legal_page_kind" NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"body_html" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "legal_pages" (
	"kind" "legal_page_kind" PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"published" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "legal_page_sections_page_kind_slug_index" ON "legal_page_sections" USING btree ("page_kind","slug");--> statement-breakpoint
CREATE INDEX "legal_page_sections_page_kind_sort_order_index" ON "legal_page_sections" USING btree ("page_kind","sort_order");