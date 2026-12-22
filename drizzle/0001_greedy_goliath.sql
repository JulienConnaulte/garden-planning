CREATE TABLE `parcels` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`group_name` text NOT NULL,
	`number` integer NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `parcels_group_number_unique` ON `parcels` (`group_name`,`number`);--> statement-breakpoint
CREATE TABLE `plantings` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`plant_id` integer NOT NULL,
	`parcel_id` integer NOT NULL,
	`week_start` text NOT NULL,
	`week_end` text NOT NULL,
	FOREIGN KEY (`plant_id`) REFERENCES `plants`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`parcel_id`) REFERENCES `parcels`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `plantings_parcel_week_start_idx` ON `plantings` (`parcel_id`,`week_start`);--> statement-breakpoint
CREATE INDEX `plantings_plant_id_idx` ON `plantings` (`plant_id`);--> statement-breakpoint
ALTER TABLE `plants` DROP COLUMN `planting_date`;