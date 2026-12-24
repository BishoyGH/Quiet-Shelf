CREATE TABLE `candidates` (
	`slug` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`original` text NOT NULL,
	`byline` text NOT NULL,
	`byline_original` text NOT NULL,
	`year` text NOT NULL,
	`kind` text NOT NULL,
	`genre` text NOT NULL,
	`blurb` text NOT NULL,
	`words` integer NOT NULL,
	`language` text NOT NULL,
	`url` text NOT NULL,
	`rights` text NOT NULL,
	FOREIGN KEY (`genre`) REFERENCES `genres`(`name`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "candidates_kind" CHECK("candidates"."kind" in ('story', 'novel', 'collection', 'book')),
	CONSTRAINT "candidates_words" CHECK("candidates"."words" > 0)
);
--> statement-breakpoint
CREATE TABLE `targets` (
	`form` text NOT NULL,
	`genre` text NOT NULL,
	`works` integer NOT NULL,
	PRIMARY KEY(`form`, `genre`),
	FOREIGN KEY (`genre`) REFERENCES `genres`(`name`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "targets_form" CHECK("targets"."form" in ('story', 'novel', 'book')),
	CONSTRAINT "targets_works" CHECK("targets"."works" > 0)
);
