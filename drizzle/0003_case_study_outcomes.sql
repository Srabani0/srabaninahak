ALTER TABLE "achievements" ADD COLUMN "outcome" varchar(16) DEFAULT 'participant' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "client_context" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "features" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "process_stages" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "design_colors" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "design_fonts" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "design_components" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "design_shots" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "test_cases" integer;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "bugs_found" integer;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "srs_url" text;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "learnings" jsonb;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "looking_for" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "creative_posts" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "testimonials" ADD COLUMN "linkedin_url" text;