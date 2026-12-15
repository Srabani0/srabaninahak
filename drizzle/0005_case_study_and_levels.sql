ALTER TYPE "public"."achievement_level" ADD VALUE 'institution' BEFORE 'university';--> statement-breakpoint
ALTER TYPE "public"."achievement_level" ADD VALUE 'inter_college' BEFORE 'university';--> statement-breakpoint
ALTER TYPE "public"."achievement_level" ADD VALUE 'district' BEFORE 'state';--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "solution" jsonb;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "challenges" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "design_notes" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "year" integer;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "duration" varchar(60);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "repo_private" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "demo_url" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "demo_email" varchar(320);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "demo_password" varchar(120);--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "qa_scope" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "test_samples" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "bug_severity" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "seo_description" varchar(200);--> statement-breakpoint
ALTER TABLE "ventures" ADD COLUMN "metrics" jsonb DEFAULT '[]'::jsonb NOT NULL;