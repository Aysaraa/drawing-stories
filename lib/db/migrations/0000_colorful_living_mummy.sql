CREATE TABLE `accounts` (
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`provider` text NOT NULL,
	`provider_account_id` text NOT NULL,
	`refresh_token` text,
	`access_token` text,
	`expires_at` integer,
	`token_type` text,
	`scope` text,
	`id_token` text,
	`session_state` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `analyses` (
	`id` text PRIMARY KEY NOT NULL,
	`drawing_id` text NOT NULL,
	`parent_user_id` text NOT NULL,
	`prompt_version` text NOT NULL,
	`model_used` text NOT NULL,
	`raw_features` text,
	`parent_report` text,
	`tokens_in` integer DEFAULT 0 NOT NULL,
	`tokens_out` integer DEFAULT 0 NOT NULL,
	`cost_usd` text DEFAULT '0' NOT NULL,
	`flagged_for_review` integer DEFAULT false NOT NULL,
	`review_status` text DEFAULT 'not_required' NOT NULL,
	`reviewed_by` text,
	`reviewed_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`drawing_id`) REFERENCES `drawings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `analyses_drawing_id_idx` ON `analyses` (`drawing_id`);--> statement-breakpoint
CREATE INDEX `analyses_parent_user_id_idx` ON `analyses` (`parent_user_id`);--> statement-breakpoint
CREATE TABLE `animated_illustrations` (
	`id` text PRIMARY KEY NOT NULL,
	`drawing_id` text NOT NULL,
	`parent_user_id` text NOT NULL,
	`style` text NOT NULL,
	`storage_path` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`drawing_id`) REFERENCES `drawings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `anim_illust_drawing_idx` ON `animated_illustrations` (`drawing_id`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_user_id` text,
	`action` text NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`metadata` text,
	`ip` text,
	`user_agent` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `children` (
	`id` text PRIMARY KEY NOT NULL,
	`parent_user_id` text NOT NULL,
	`display_name_encrypted` text NOT NULL,
	`birth_year_encrypted` text NOT NULL,
	`gender_hint` text,
	`notes_encrypted` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`parent_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `children_parent_user_id_idx` ON `children` (`parent_user_id`);--> statement-breakpoint
CREATE TABLE `credit_grants` (
	`id` text PRIMARY KEY NOT NULL,
	`granted_to` text NOT NULL,
	`granted_by` text NOT NULL,
	`service` text NOT NULL,
	`amount` integer NOT NULL,
	`note` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`granted_to`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`granted_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `credit_grants_granted_to_idx` ON `credit_grants` (`granted_to`);--> statement-breakpoint
CREATE INDEX `credit_grants_granted_by_idx` ON `credit_grants` (`granted_by`);--> statement-breakpoint
CREATE TABLE `drawings` (
	`id` text PRIMARY KEY NOT NULL,
	`child_id` text NOT NULL,
	`parent_user_id` text NOT NULL,
	`storage_path` text NOT NULL,
	`thumbnail_path` text NOT NULL,
	`file_size_bytes` integer NOT NULL,
	`width_px` integer NOT NULL,
	`height_px` integer NOT NULL,
	`content_hash` text NOT NULL,
	`animated_image_path` text,
	`animated_style` text,
	`animated_path_storybook` text,
	`animated_path_cartoon` text,
	`animated_path_anime` text,
	`uploaded_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`child_id`) REFERENCES `children`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `drawings_child_id_idx` ON `drawings` (`child_id`);--> statement-breakpoint
CREATE INDEX `drawings_parent_user_id_idx` ON `drawings` (`parent_user_id`);--> statement-breakpoint
CREATE TABLE `rate_limit_violations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`ip` text NOT NULL,
	`endpoint` text NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`session_token` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`expires` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `stories` (
	`id` text PRIMARY KEY NOT NULL,
	`drawing_id` text NOT NULL,
	`parent_user_id` text NOT NULL,
	`story_text` text NOT NULL,
	`character_image_path` text,
	`audio_path` text,
	`genre` text,
	`length_preset` text,
	`regeneration_of` text,
	`parent_rating` integer,
	`child_liked_it` integer,
	`prompt_version` text,
	`model_used` text,
	`tokens_in` integer DEFAULT 0 NOT NULL,
	`tokens_out` integer DEFAULT 0 NOT NULL,
	`cost_usd` text DEFAULT '0' NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`drawing_id`) REFERENCES `drawings`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`parent_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `stories_drawing_id_idx` ON `stories` (`drawing_id`);--> statement-breakpoint
CREATE INDEX `stories_parent_user_id_idx` ON `stories` (`parent_user_id`);--> statement-breakpoint
CREATE INDEX `stories_genre_idx` ON `stories` (`genre`);--> statement-breakpoint
CREATE TABLE `system_config` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`value_type` text NOT NULL,
	`description` text NOT NULL,
	`updated_by` text,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`updated_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `usage_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`event_type` text NOT NULL,
	`cost_usd` text DEFAULT '0' NOT NULL,
	`tokens_in` integer DEFAULT 0 NOT NULL,
	`tokens_out` integer DEFAULT 0 NOT NULL,
	`succeeded` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `usage_events_user_id_idx` ON `usage_events` (`user_id`);--> statement-breakpoint
CREATE INDEX `usage_events_created_at_idx` ON `usage_events` (`created_at`);--> statement-breakpoint
CREATE INDEX `usage_events_user_id_created_at_idx` ON `usage_events` (`user_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`email_verified_at` integer,
	`image` text,
	`password_hash` text,
	`role` text DEFAULT 'parent' NOT NULL,
	`display_name` text,
	`daily_quota` integer DEFAULT 20 NOT NULL,
	`monthly_quota` integer DEFAULT 200 NOT NULL,
	`analyze_credits` integer DEFAULT 0 NOT NULL,
	`story_credits` integer DEFAULT 0 NOT NULL,
	`illustration_credits` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`pending_deletion_at` text,
	`last_login_at` text,
	`failed_login_attempts` integer DEFAULT 0 NOT NULL,
	`locked_until` text,
	`preferred_voice_name` text,
	`preferred_rate` text DEFAULT '0.85' NOT NULL,
	`preferred_pitch` text DEFAULT '1.1' NOT NULL,
	`preferred_language` text DEFAULT 'en-US' NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `verification_tokens` (
	`identifier` text NOT NULL,
	`token` text NOT NULL,
	`expires` integer NOT NULL
);
