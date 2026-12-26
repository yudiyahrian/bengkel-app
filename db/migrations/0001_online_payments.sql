CREATE TABLE `online_payments` (
	`id` varchar(128) NOT NULL,
	`invoice_id` varchar(128),
	`xendit_id` varchar(128),
	`url` text,
	`amount` decimal(15,2) NOT NULL,
	`status` enum('pending','paid','expired') NOT NULL DEFAULT 'pending',
	`paid_amount` decimal(15,2),
	`paid_at` timestamp,
	`expires_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `online_payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `online_payments` ADD CONSTRAINT `online_payments_invoice_id_invoices_id_fk` FOREIGN KEY (`invoice_id`) REFERENCES `invoices`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `online_payments_invoice_id_idx` ON `online_payments` (`invoice_id`);