CREATE TABLE `alignment_edits` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`source_id` text NOT NULL,
	`session` text NOT NULL,
	`at` text NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action
);
