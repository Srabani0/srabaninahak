CREATE TYPE "public"."achievement_level" AS ENUM('college', 'state', 'national', 'international');--> statement-breakpoint
CREATE TYPE "public"."content_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TYPE "public"."experience_type" AS ENUM('full_time', 'part_time', 'internship', 'freelance', 'client');--> statement-breakpoint
CREATE TYPE "public"."media_entity" AS ENUM('project', 'achievement', 'experience', 'venture', 'event', 'gallery_album', 'blog_post', 'creative', 'about');--> statement-breakpoint
CREATE TYPE "public"."media_resource_type" AS ENUM('image', 'raw', 'video');--> statement-breakpoint
CREATE TYPE "public"."message_source" AS ENUM('form', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."message_status" AS ENUM('new', 'read', 'replied', 'archived');--> statement-breakpoint
CREATE TYPE "public"."skill_category" AS ENUM('design', 'frontend', 'backend', 'qa', 'tools', 'soft');--> statement-breakpoint
CREATE TYPE "public"."venture_stage" AS ENUM('idea', 'validation', 'prototype', 'mvp', 'launched', 'paused');--> statement-breakpoint
CREATE TABLE "achievement_projects" (
	"achievement_id" uuid NOT NULL,
	"project_id" uuid NOT NULL,
	CONSTRAINT "achievement_projects_achievement_id_project_id_pk" PRIMARY KEY("achievement_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"date" date NOT NULL,
	"organizer" varchar(200),
	"level" "achievement_level" DEFAULT 'college' NOT NULL,
	"category" varchar(80) DEFAULT 'Competition' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"certificate_url" text,
	"certificate_public_id" text,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" varchar(320) NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	CONSTRAINT "admins_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "blog_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"excerpt" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"reading_minutes" integer DEFAULT 1 NOT NULL,
	"published_at" timestamp with time zone,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"category" varchar(80) DEFAULT 'Certificate' NOT NULL,
	"description" text,
	"file_url" text NOT NULL,
	"public_id" text,
	"format" varchar(20),
	"issued_by" varchar(200),
	"issued_date" date,
	"is_public" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"role" varchar(200) NOT NULL,
	"date" date NOT NULL,
	"location" varchar(200),
	"description" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" varchar(200) NOT NULL,
	"company_url" text,
	"role" varchar(200) NOT NULL,
	"type" "experience_type" DEFAULT 'full_time' NOT NULL,
	"location" varchar(120),
	"start_date" date NOT NULL,
	"end_date" date,
	"is_current" boolean DEFAULT false NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"responsibilities" text[] DEFAULT '{}'::text[] NOT NULL,
	"tech" text[] DEFAULT '{}'::text[] NOT NULL,
	"logo_url" text,
	"logo_public_id" text,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gallery_albums" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"event_date" date,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ip" varchar(64) NOT NULL,
	"email" varchar(320),
	"success" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"url" text NOT NULL,
	"public_id" text,
	"alt_text" text NOT NULL,
	"caption" text,
	"width" integer,
	"height" integer,
	"format" varchar(20),
	"bytes" integer,
	"resource_type" "media_resource_type" DEFAULT 'image' NOT NULL,
	"entity_type" "media_entity",
	"entity_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(320) NOT NULL,
	"phone" varchar(32),
	"subject" varchar(200),
	"message" text NOT NULL,
	"source" "message_source" DEFAULT 'form' NOT NULL,
	"status" "message_status" DEFAULT 'new' NOT NULL,
	"ip_hash" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "page_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"path" varchar(512) NOT NULL,
	"referrer" varchar(512),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_skills" (
	"project_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "project_skills_project_id_skill_id_pk" PRIMARY KEY("project_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"content" jsonb,
	"category" varchar(80) DEFAULT 'Web App' NOT NULL,
	"tech_stack" text[] DEFAULT '{}'::text[] NOT NULL,
	"role" varchar(200),
	"team" varchar(200),
	"start_date" date,
	"end_date" date,
	"live_url" text,
	"repo_url" text,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"problem" jsonb,
	"process" jsonb,
	"build" jsonb,
	"testing" jsonb,
	"results" jsonb,
	"metrics" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"owner_name" varchar(120) DEFAULT 'Srabani' NOT NULL,
	"hero_title" text DEFAULT '' NOT NULL,
	"hero_subtitle" text DEFAULT '' NOT NULL,
	"hero_roles" text[] DEFAULT '{}'::text[] NOT NULL,
	"currently_status" text DEFAULT '' NOT NULL,
	"about_short" text DEFAULT '' NOT NULL,
	"about_long" jsonb,
	"photo_url" text,
	"photo_public_id" text,
	"photo_alt" text,
	"email" varchar(320) DEFAULT '' NOT NULL,
	"whatsapp_number" varchar(20) DEFAULT '' NOT NULL,
	"whatsapp_message" text DEFAULT '' NOT NULL,
	"location" varchar(120) DEFAULT '' NOT NULL,
	"availability" varchar(16) DEFAULT 'open' NOT NULL,
	"availability_note" text DEFAULT '' NOT NULL,
	"socials" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"resume_url" text,
	"resume_public_id" text,
	"accent_color" varchar(9) DEFAULT '#FF5A3C' NOT NULL,
	"show_whatsapp_fab" boolean DEFAULT true NOT NULL,
	"stats" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"timeline" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"values" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"fun_facts" text[] DEFAULT '{}'::text[] NOT NULL,
	"what_i_do" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"creative" jsonb,
	"seo" jsonb DEFAULT '{"title":"","description":"","keywords":[]}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "site_settings_singleton" CHECK ("site_settings"."id" = 1),
	CONSTRAINT "site_settings_availability" CHECK ("site_settings"."availability" IN ('open','limited','busy'))
);
--> statement-breakpoint
CREATE TABLE "skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"category" "skill_category" NOT NULL,
	"proficiency" smallint DEFAULT 3 NOT NULL,
	"icon" varchar(80),
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_proficiency_range" CHECK ("skills"."proficiency" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "testimonials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"role" varchar(120),
	"company" varchar(120),
	"quote" text NOT NULL,
	"avatar_url" text,
	"avatar_public_id" text,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ventures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"tagline" varchar(300) DEFAULT '' NOT NULL,
	"vision" text DEFAULT '' NOT NULL,
	"problem" text DEFAULT '' NOT NULL,
	"solution" text DEFAULT '' NOT NULL,
	"stage" "venture_stage" DEFAULT 'idea' NOT NULL,
	"milestones" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"content" jsonb,
	"cover_image_url" text,
	"cover_public_id" text,
	"cover_image_alt" text,
	"links" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"status" "content_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "achievement_projects" ADD CONSTRAINT "achievement_projects_achievement_id_achievements_id_fk" FOREIGN KEY ("achievement_id") REFERENCES "public"."achievements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievement_projects" ADD CONSTRAINT "achievement_projects_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_skills" ADD CONSTRAINT "project_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "achievement_projects_project_idx" ON "achievement_projects" USING btree ("project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "achievements_slug_idx" ON "achievements" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "achievements_status_idx" ON "achievements" USING btree ("status");--> statement-breakpoint
CREATE INDEX "achievements_sort_idx" ON "achievements" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "achievements_date_idx" ON "achievements" USING btree ("date");--> statement-breakpoint
CREATE INDEX "achievements_created_idx" ON "achievements" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "blog_posts_slug_idx" ON "blog_posts" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "blog_posts_status_idx" ON "blog_posts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "blog_posts_published_idx" ON "blog_posts" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "documents_public_idx" ON "documents" USING btree ("is_public");--> statement-breakpoint
CREATE INDEX "documents_category_sort_idx" ON "documents" USING btree ("category","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "events_status_idx" ON "events" USING btree ("status");--> statement-breakpoint
CREATE INDEX "events_sort_idx" ON "events" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "events_date_idx" ON "events" USING btree ("date");--> statement-breakpoint
CREATE INDEX "experiences_status_idx" ON "experiences" USING btree ("status");--> statement-breakpoint
CREATE INDEX "experiences_sort_idx" ON "experiences" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "experiences_created_idx" ON "experiences" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "gallery_albums_slug_idx" ON "gallery_albums" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "gallery_albums_status_idx" ON "gallery_albums" USING btree ("status");--> statement-breakpoint
CREATE INDEX "gallery_albums_sort_idx" ON "gallery_albums" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "login_attempts_ip_created_idx" ON "login_attempts" USING btree ("ip","created_at");--> statement-breakpoint
CREATE INDEX "media_entity_idx" ON "media" USING btree ("entity_type","entity_id","sort_order");--> statement-breakpoint
CREATE INDEX "media_public_id_idx" ON "media" USING btree ("public_id");--> statement-breakpoint
CREATE INDEX "media_created_idx" ON "media" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "messages_status_idx" ON "messages" USING btree ("status");--> statement-breakpoint
CREATE INDEX "messages_created_idx" ON "messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "messages_ip_created_idx" ON "messages" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "page_views_created_idx" ON "page_views" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "page_views_path_idx" ON "page_views" USING btree ("path");--> statement-breakpoint
CREATE INDEX "project_skills_skill_idx" ON "project_skills" USING btree ("skill_id");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_slug_idx" ON "projects" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "projects_status_idx" ON "projects" USING btree ("status");--> statement-breakpoint
CREATE INDEX "projects_sort_idx" ON "projects" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "projects_created_idx" ON "projects" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "skills_name_idx" ON "skills" USING btree ("name");--> statement-breakpoint
CREATE INDEX "skills_category_sort_idx" ON "skills" USING btree ("category","sort_order");--> statement-breakpoint
CREATE INDEX "testimonials_status_sort_idx" ON "testimonials" USING btree ("status","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "ventures_slug_idx" ON "ventures" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "ventures_status_idx" ON "ventures" USING btree ("status");--> statement-breakpoint
CREATE INDEX "ventures_sort_idx" ON "ventures" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "ventures_created_idx" ON "ventures" USING btree ("created_at");