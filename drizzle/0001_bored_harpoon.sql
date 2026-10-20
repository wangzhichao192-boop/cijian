CREATE TABLE `mastery` (
	`user_id` text NOT NULL,
	`word_id` text NOT NULL,
	`saved` integer NOT NULL,
	`changed_at` text NOT NULL,
	`operation_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `mastery_user_word` ON `mastery` (`user_id`,`word_id`);