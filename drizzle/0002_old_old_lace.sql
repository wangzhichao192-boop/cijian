CREATE TABLE `leisure` (
	`user_id` text NOT NULL,
	`item_key` text NOT NULL,
	`value` text NOT NULL,
	`changed_at` text NOT NULL,
	`operation_id` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `leisure_user_item` ON `leisure` (`user_id`,`item_key`);