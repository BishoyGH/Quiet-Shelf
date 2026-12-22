CREATE TABLE `chapter_edits` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`session` text NOT NULL,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
ALTER TABLE `reviews` ADD `finished_at` text;