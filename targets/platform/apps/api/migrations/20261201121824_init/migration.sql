CREATE TABLE `notes` (
	`id` text PRIMARY KEY,
	`body` text NOT NULL,
	`created_by` text NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `platform_sync` (
	`name` text PRIMARY KEY,
	`since` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `notes_created_by_idx` ON `notes` (`created_by`);