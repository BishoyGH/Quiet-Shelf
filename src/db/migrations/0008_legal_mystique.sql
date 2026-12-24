CREATE TABLE `chapter_outlines` (
	`work` text NOT NULL,
	`number` integer NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`note` text,
	`source_from` integer NOT NULL,
	`source_to` integer NOT NULL,
	`source_hash` text NOT NULL,
	`marks` text NOT NULL,
	`skips` text NOT NULL,
	PRIMARY KEY(`work`, `number`),
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "chapter_outlines_source_hash" CHECK(length("chapter_outlines"."source_hash") = 64 and "chapter_outlines"."source_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "chapter_outlines_range" CHECK("chapter_outlines"."source_from" > 0 and "chapter_outlines"."source_to" >= "chapter_outlines"."source_from")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chapter_outlines_work_position_unique` ON `chapter_outlines` (`work`,`position`);--> statement-breakpoint
ALTER TABLE `works` ADD `priority` integer;--> statement-breakpoint
ALTER TABLE `works` ADD `translating_since` text;--> statement-breakpoint
ALTER TABLE `works` ADD `cleared_reason` text;--> statement-breakpoint
CREATE UNIQUE INDEX `works_priority_unique` ON `works` (`priority`);