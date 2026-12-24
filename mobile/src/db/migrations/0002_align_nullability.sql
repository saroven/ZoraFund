CREATE TABLE `debts_new` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`linked_account_id` text,
	`name` text NOT NULL,
	`type` text,
	`lender_name` text,
	`contact_id` text,
	`total_amount` real NOT NULL,
	`current_balance` real NOT NULL,
	`interest_rate` real,
	`minimum_payment` real,
	`next_payment_date` text,
	`start_date` text,
	`tenure_months` integer,
	`last_paid_at` text,
	`status` text DEFAULT 'active' NOT NULL,
	`color` text,
	`notes` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
INSERT INTO `debts_new` (`id`, `user_id`, `linked_account_id`, `name`, `type`, `lender_name`, `contact_id`, `total_amount`, `current_balance`, `interest_rate`, `minimum_payment`, `next_payment_date`, `start_date`, `tenure_months`, `last_paid_at`, `status`, `color`, `notes`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op`) SELECT `id`, `user_id`, `linked_account_id`, `name`, `type`, `lender_name`, `contact_id`, `total_amount`, `current_balance`, `interest_rate`, `minimum_payment`, `next_payment_date`, `start_date`, `tenure_months`, `last_paid_at`, `status`, `color`, `notes`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op` FROM `debts`;
--> statement-breakpoint
DROP TABLE `debts`;
--> statement-breakpoint
ALTER TABLE `debts_new` RENAME TO `debts`;
--> statement-breakpoint
CREATE TABLE `transactions_new` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text NOT NULL,
	`to_account_id` text,
	`category_id` text,
	`debt_id` text,
	`lending_id` text,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`transaction_date` text NOT NULL,
	`description` text,
	`notes` text,
	`payee` text,
	`reference` text,
	`is_recurring` integer DEFAULT 0 NOT NULL,
	`tags` text,
	`metadata` text,
	`receipt_local_uri` text,
	`receipt_remote_url` text,
	`receipt_status` text DEFAULT 'none' NOT NULL,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
INSERT INTO `transactions_new` (`id`, `user_id`, `account_id`, `to_account_id`, `category_id`, `debt_id`, `lending_id`, `type`, `amount`, `transaction_date`, `description`, `notes`, `payee`, `reference`, `is_recurring`, `tags`, `metadata`, `receipt_local_uri`, `receipt_remote_url`, `receipt_status`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op`) SELECT `id`, `user_id`, COALESCE(`account_id`, ''), `to_account_id`, `category_id`, `debt_id`, `lending_id`, `type`, `amount`, `transaction_date`, `description`, `notes`, `payee`, `reference`, `is_recurring`, `tags`, `metadata`, `receipt_local_uri`, `receipt_remote_url`, `receipt_status`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op` FROM `transactions`;
--> statement-breakpoint
DROP TABLE `transactions`;
--> statement-breakpoint
ALTER TABLE `transactions_new` RENAME TO `transactions`;
--> statement-breakpoint
CREATE INDEX `transactions_account_idx` ON `transactions` (`account_id`);
--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);
--> statement-breakpoint
CREATE INDEX `transactions_date_idx` ON `transactions` (`transaction_date`);
--> statement-breakpoint
CREATE INDEX `transactions_dirty_idx` ON `transactions` (`dirty`);
--> statement-breakpoint
CREATE INDEX `transactions_updated_idx` ON `transactions` (`client_updated_at`);
--> statement-breakpoint
CREATE TABLE `recurring_new` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text,
	`to_account_id` text,
	`category_id` text,
	`name` text NOT NULL,
	`description` text,
	`type` text NOT NULL,
	`amount` real NOT NULL,
	`frequency` text NOT NULL,
	`billing_day` integer,
	`next_due_date` text NOT NULL,
	`last_paid_date` text,
	`end_date` text,
	`total_cycles` integer,
	`cycles_completed` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`auto_record` integer DEFAULT 0 NOT NULL,
	`reminder_days` integer DEFAULT 3 NOT NULL,
	`channels` text,
	`metadata` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
INSERT INTO `recurring_new` (`id`, `user_id`, `account_id`, `to_account_id`, `category_id`, `name`, `description`, `type`, `amount`, `frequency`, `billing_day`, `next_due_date`, `last_paid_date`, `end_date`, `total_cycles`, `cycles_completed`, `status`, `auto_record`, `reminder_days`, `channels`, `metadata`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op`) SELECT `id`, `user_id`, `account_id`, `to_account_id`, `category_id`, `name`, `description`, `type`, `amount`, `frequency`, `billing_day`, COALESCE(`next_due_date`, ''), `last_paid_date`, `end_date`, `total_cycles`, `cycles_completed`, `status`, `auto_record`, `reminder_days`, `channels`, `metadata`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op` FROM `recurring`;
--> statement-breakpoint
DROP TABLE `recurring`;
--> statement-breakpoint
ALTER TABLE `recurring_new` RENAME TO `recurring`;
--> statement-breakpoint
CREATE INDEX `recurring_due_idx` ON `recurring` (`next_due_date`);
--> statement-breakpoint
CREATE INDEX `recurring_status_idx` ON `recurring` (`status`);
--> statement-breakpoint
CREATE TABLE `insights_new` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`severity` text NOT NULL,
	`data` text,
	`is_read` integer DEFAULT 0 NOT NULL,
	`is_actionable` integer DEFAULT 0 NOT NULL,
	`action_url` text,
	`expires_at` integer,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
INSERT INTO `insights_new` (`id`, `user_id`, `type`, `title`, `description`, `severity`, `data`, `is_read`, `is_actionable`, `action_url`, `expires_at`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op`) SELECT `id`, `user_id`, COALESCE(`type`, 'general'), COALESCE(`title`, ''), COALESCE(`description`, ''), COALESCE(`severity`, 'info'), `data`, `is_read`, `is_actionable`, `action_url`, `expires_at`, `server_updated_at`, `client_updated_at`, `deleted_at`, `dirty`, `pending_op` FROM `insights`;
--> statement-breakpoint
DROP TABLE `insights`;
--> statement-breakpoint
ALTER TABLE `insights_new` RENAME TO `insights`;
