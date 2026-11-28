CREATE TABLE IF NOT EXISTS `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`email` text,
	`relationship` text,
	`notes` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `contacts_name_idx` ON `contacts` (`name`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `contacts_dirty_idx` ON `contacts` (`dirty`);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `lendings` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`contact_id` text,
	`linked_account_id` text,
	`borrower_name` text NOT NULL,
	`borrower_contact` text,
	`purpose` text,
	`principal_amount` real NOT NULL,
	`outstanding_balance` real NOT NULL,
	`lent_on` text NOT NULL,
	`due_date` text,
	`last_repaid_at` text,
	`last_disbursed_at` text,
	`status` text DEFAULT 'active' NOT NULL,
	`include_in_net_worth` integer DEFAULT 0 NOT NULL,
	`color` text,
	`notes` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `lendings_status_idx` ON `lendings` (`status`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `lendings_contact_idx` ON `lendings` (`contact_id`);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `lendings_dirty_idx` ON `lendings` (`dirty`);
--> statement-breakpoint
ALTER TABLE `transactions` ADD COLUMN `lending_id` text;
--> statement-breakpoint
ALTER TABLE `debts` ADD COLUMN `contact_id` text;
