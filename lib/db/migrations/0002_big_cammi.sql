ALTER TABLE `stories` ADD `genre` text;--> statement-breakpoint
ALTER TABLE `stories` ADD `length_preset` text;--> statement-breakpoint
ALTER TABLE `stories` ADD `regeneration_of` text;--> statement-breakpoint
ALTER TABLE `stories` ADD `parent_rating` integer;--> statement-breakpoint
ALTER TABLE `stories` ADD `child_liked_it` integer;--> statement-breakpoint
ALTER TABLE `stories` ADD `prompt_version` text;--> statement-breakpoint
ALTER TABLE `stories` ADD `model_used` text;--> statement-breakpoint
ALTER TABLE `stories` ADD `updated_at` text DEFAULT (datetime('now')) NOT NULL;--> statement-breakpoint
CREATE INDEX `stories_genre_idx` ON `stories` (`genre`);--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_voice_name` text;--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_rate` text DEFAULT '0.85' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_pitch` text DEFAULT '1.1' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_language` text DEFAULT 'en-US' NOT NULL;