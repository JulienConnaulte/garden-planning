ALTER TABLE `parcels` ADD `map_x` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `parcels` ADD `map_y` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `parcels` ADD `map_width` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `parcels` ADD `map_height` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = 145,
    `map_y` = 780 + `id` * 18,
    `map_width` = 180,
    `map_height` = 18;
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = 524,
    `map_y` = CASE `name`
      WHEN '18' THEN 30 WHEN '17' THEN 65 WHEN '16' THEN 100
      WHEN '15' THEN 135 WHEN '14' THEN 170 WHEN '13' THEN 205
      WHEN '12bis' THEN 240 WHEN '12' THEN 275 WHEN '11' THEN 310
      WHEN '10' THEN 345 WHEN '9' THEN 380 WHEN '8' THEN 415
      WHEN '7' THEN 450 WHEN '6' THEN 485 WHEN '5' THEN 520
      WHEN '4' THEN 555 WHEN '3' THEN 590 WHEN '2' THEN 625
      ELSE 660
    END,
    `map_width` = 188,
    `map_height` = 22
WHERE `group_name` = '1';
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = CASE WHEN `name` = '8' THEN 234 ELSE 286 END,
    `map_y` = CASE WHEN `name` = '8' THEN 45 ELSE 45 + (CAST(`name` AS INTEGER) - 1) * 25 END,
    `map_width` = CASE WHEN `name` = '8' THEN 28 ELSE 210 END,
    `map_height` = CASE WHEN `name` = '8' THEN 168 ELSE 18 END
WHERE `group_name` = '2';
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = 82 + (CAST(`name` AS INTEGER) - 1) * 32,
    `map_y` = 292,
    `map_width` = 23,
    `map_height` = 150
WHERE `group_name` = '3';
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = CASE
      WHEN `name` = 'Tonnelle' THEN 293
      WHEN `name` = '12' THEN 294
      WHEN CAST(`name` AS INTEGER) BETWEEN 1 AND 4 THEN 478 - (CAST(`name` AS INTEGER) - 1) * 30
      ELSE 267 - (CAST(`name` AS INTEGER) - 5) * 32
    END,
    `map_y` = CASE WHEN `name` = '12' THEN 713 ELSE 507 END,
    `map_width` = CASE WHEN `name` = 'Tonnelle' THEN 89 WHEN `name` = '12' THEN 184 ELSE 22 END,
    `map_height` = CASE WHEN `name` = '12' THEN 18 ELSE 190 END
WHERE `group_name` = '4';
--> statement-breakpoint
UPDATE `parcels`
SET `map_x` = 81,
    `map_y` = 35,
    `map_width` = 135,
    `map_height` = 170
WHERE `group_name` = 'Jardin des simples';