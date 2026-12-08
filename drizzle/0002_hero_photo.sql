ALTER TABLE "site_settings" ADD COLUMN "hero_photo_url" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_photo_public_id" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_photo_alt" text;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "hero_photo_position" varchar(16) DEFAULT 'center' NOT NULL;