CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`type` text,
	`provider` text,
	`account_number` text,
	`balance` real DEFAULT 0 NOT NULL,
	`initial_balance` real DEFAULT 0 NOT NULL,
	`currency` text DEFAULT 'BDT' NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`include_in_net_worth` integer DEFAULT 1 NOT NULL,
	`notes` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE INDEX `accounts_dirty_idx` ON `accounts` (`dirty`);--> statement-breakpoint
CREATE INDEX `accounts_updated_idx` ON `accounts` (`client_updated_at`);--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`category_id` text,
	`amount` real NOT NULL,
	`month` text NOT NULL,
	`notes` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE INDEX `budgets_month_idx` ON `budgets` (`month`);--> statement-breakpoint
CREATE INDEX `budgets_category_idx` ON `budgets` (`category_id`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text,
	`name` text NOT NULL,
	`type` text,
	`color` text,
	`icon` text,
	`is_system` integer DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE TABLE `debts` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`linked_account_id` text,
	`name` text NOT NULL,
	`type` text,
	`lender_name` text,
	`total_amount` real NOT NULL,
	`current_balance` real NOT NULL,
	`interest_rate` real DEFAULT 0 NOT NULL,
	`minimum_payment` real DEFAULT 0 NOT NULL,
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
CREATE TABLE `goals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`target_amount` real NOT NULL,
	`current_amount` real DEFAULT 0 NOT NULL,
	`currency` text DEFAULT 'BDT' NOT NULL,
	`target_date` text,
	`status` text DEFAULT 'active' NOT NULL,
	`priority` text DEFAULT 'medium' NOT NULL,
	`notes` text,
	`metadata` text,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE TABLE `insights` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`type` text,
	`title` text,
	`description` text,
	`severity` text,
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
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`type` text NOT NULL,
	`notifiable_type` text,
	`notifiable_id` text,
	`data` text,
	`read_at` integer,
	`server_updated_at` integer,
	`client_updated_at` integer DEFAULT (strftime('%s','now') * 1000) NOT NULL,
	`deleted_at` integer,
	`dirty` integer DEFAULT 0 NOT NULL,
	`pending_op` text
);
--> statement-breakpoint
CREATE TABLE `outbox_mutations` (
	`id` text PRIMARY KEY NOT NULL,
	`entity` text NOT NULL,
	`action` text NOT NULL,
	`entity_id` text NOT NULL,
	`client_id` text NOT NULL,
	`payload` text NOT NULL,
	`client_updated_at` integer NOT NULL,
	`receipt_uri` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_retry_at` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outbox_mutations_client_id_unique` ON `outbox_mutations` (`client_id`);--> statement-breakpoint
CREATE INDEX `outbox_ready_idx` ON `outbox_mutations` (`next_retry_at`,`created_at`);--> statement-breakpoint
CREATE INDEX `outbox_entity_idx` ON `outbox_mutations` (`entity`,`entity_id`);--> statement-breakpoint
CREATE TABLE `recurring` (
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
	`next_due_date` text,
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
CREATE INDEX `recurring_due_idx` ON `recurring` (`next_due_date`);--> statement-breakpoint
CREATE INDEX `recurring_status_idx` ON `recurring` (`status`);--> statement-breakpoint
CREATE TABLE `sync_meta` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`account_id` text,
	`to_account_id` text,
	`category_id` text,
	`debt_id` text,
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
CREATE INDEX `transactions_account_idx` ON `transactions` (`account_id`);--> statement-breakpoint
CREATE INDEX `transactions_category_idx` ON `transactions` (`category_id`);--> statement-breakpoint
CREATE INDEX `transactions_date_idx` ON `transactions` (`transaction_date`);--> statement-breakpoint
CREATE INDEX `transactions_dirty_idx` ON `transactions` (`dirty`);--> statement-breakpoint
CREATE INDEX `transactions_updated_idx` ON `transactions` (`client_updated_at`);