CREATE TABLE `note_works` (
	`note` text NOT NULL,
	`work` text NOT NULL,
	PRIMARY KEY(`note`, `work`),
	FOREIGN KEY (`note`) REFERENCES `notes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`origin` text NOT NULL,
	`heading` text,
	`text` text NOT NULL,
	CONSTRAINT "notes_kind" CHECK("notes"."kind" in ('report', 'open-point', 'style'))
);
