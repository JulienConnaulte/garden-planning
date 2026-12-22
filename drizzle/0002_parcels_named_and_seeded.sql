PRAGMA defer_foreign_keys = ON;
--> statement-breakpoint
CREATE TABLE `parcels_new` (
  `id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
  `group_name` text NOT NULL,
  `name` text NOT NULL,
  `description` text
);
--> statement-breakpoint
INSERT INTO `parcels_new` (`id`, `group_name`, `name`, `description`)
SELECT `id`, `group_name`, CAST(`number` AS TEXT), `description`
FROM `parcels`;
--> statement-breakpoint
DROP TABLE `parcels`;
--> statement-breakpoint
ALTER TABLE `parcels_new` RENAME TO `parcels`;
--> statement-breakpoint
CREATE UNIQUE INDEX `parcels_group_name_unique`
ON `parcels` (`group_name`, `name`);