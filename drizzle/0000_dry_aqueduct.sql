CREATE TABLE `attempts` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`event_id` text NOT NULL,
	`body` text NOT NULL,
	`imported_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `attempt_user_event` ON `attempts` (`user_id`,`event_id`);--> statement-breakpoint
CREATE TABLE `favorites` (
	`user_id` text NOT NULL,
	`word_id` text NOT NULL,
	`saved` integer NOT NULL,
	`changed_at` text NOT NULL,
	`operation_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `favorite_user_word` ON `favorites` (`user_id`,`word_id`);