CREATE TABLE `alignments` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`source_id` text NOT NULL,
	`chapter_hash` text NOT NULL,
	`source_hash` text NOT NULL,
	`arabic_paragraphs` text NOT NULL,
	`source_paragraphs` text NOT NULL,
	`reason` text,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "alignments_chapter_hash" CHECK(length("alignments"."chapter_hash") = 64 and "alignments"."chapter_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "alignments_source_hash" CHECK(length("alignments"."source_hash") = 64 and "alignments"."source_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "alignments_gap_reason" CHECK((json_array_length("alignments"."arabic_paragraphs") > 0 and json_array_length("alignments"."source_paragraphs") > 0) or length(trim(coalesce("alignments"."reason", ''))) > 0)
);
--> statement-breakpoint
CREATE TABLE `allowlist` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text,
	`chapter` integer,
	`check_name` text NOT NULL,
	`value` text NOT NULL,
	`reason` text NOT NULL,
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "allowlist_reason" CHECK(length(trim("allowlist"."reason")) > 0)
);
--> statement-breakpoint
CREATE TABLE `authors` (
	`name` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bible_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`reference` text NOT NULL,
	`text` text NOT NULL,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `chapters` (
	`work` text NOT NULL,
	`number` integer NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`note` text,
	`body` text NOT NULL,
	`body_hash` text NOT NULL,
	`draft_session` text,
	PRIMARY KEY(`work`, `number`),
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "chapters_number" CHECK("chapters"."number" > 0),
	CONSTRAINT "chapters_body_hash" CHECK(length("chapters"."body_hash") = 64 and "chapters"."body_hash" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chapters_work_position_unique` ON `chapters` (`work`,`position`);--> statement-breakpoint
CREATE TABLE `checks` (
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`chapter_hash` text NOT NULL,
	`name` text NOT NULL,
	`version` integer NOT NULL,
	`result` text NOT NULL,
	`details` text,
	PRIMARY KEY(`work`, `chapter`, `chapter_hash`, `name`, `version`),
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "checks_result" CHECK("checks"."result" in ('pass', 'warn', 'fail')),
	CONSTRAINT "checks_chapter_hash" CHECK(length("checks"."chapter_hash") = 64 and "checks"."chapter_hash" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE TABLE `findings` (
	`id` text PRIMARY KEY NOT NULL,
	`review` text NOT NULL,
	`paragraph` integer,
	`source_quote` text,
	`arabic_before` text,
	`arabic_after` text,
	`category` text NOT NULL,
	`severity` text NOT NULL,
	`status` text NOT NULL,
	`reason` text,
	FOREIGN KEY (`review`) REFERENCES `reviews`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "findings_category" CHECK("findings"."category" in ('omission', 'addition', 'meaning', 'name', 'register', 'dialect', 'grammar', 'readability', 'bug')),
	CONSTRAINT "findings_severity" CHECK("findings"."severity" in ('critical', 'major', 'minor')),
	CONSTRAINT "findings_status" CHECK("findings"."status" in ('open', 'fixed', 'rejected')),
	CONSTRAINT "findings_rejected_reason" CHECK("findings"."status" <> 'rejected' or length(trim(coalesce("findings"."reason", ''))) > 0)
);
--> statement-breakpoint
CREATE TABLE `genres` (
	`name` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `genres_position_unique` ON `genres` (`position`);--> statement-breakpoint
CREATE TABLE `glossary` (
	`id` text PRIMARY KEY NOT NULL,
	`english` text NOT NULL,
	`original_form` text,
	`arabic` text NOT NULL,
	`notes` text,
	`work` text,
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `glossary_english` ON `glossary` (`english`);--> statement-breakpoint
CREATE TABLE `images` (
	`work` text NOT NULL,
	`file` text NOT NULL,
	`alt` text NOT NULL,
	`caption` text,
	`source` text,
	PRIMARY KEY(`work`, `file`),
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`stage` text NOT NULL,
	`session` text NOT NULL,
	`model` text NOT NULL,
	`source_hash` text NOT NULL,
	`text_hash_before` text NOT NULL,
	`text_hash_after` text,
	`coverage` real,
	`scores` text,
	`verdict` text,
	`started_at` text NOT NULL,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "reviews_stage" CHECK("reviews"."stage" in ('review', 'verify', 'audit')),
	CONSTRAINT "reviews_verdict" CHECK("reviews"."verdict" in ('passed', 'failed')),
	CONSTRAINT "reviews_coverage" CHECK("reviews"."coverage" between 0 and 1),
	CONSTRAINT "reviews_source_hash" CHECK(length("reviews"."source_hash") = 64 and "reviews"."source_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "reviews_text_hash_before" CHECK(length("reviews"."text_hash_before") = 64 and "reviews"."text_hash_before" not glob '*[^0-9a-f]*'),
	CONSTRAINT "reviews_text_hash_after" CHECK(length("reviews"."text_hash_after") = 64 and "reviews"."text_hash_after" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE TABLE `shelves` (
	`slug` text PRIMARY KEY NOT NULL,
	`position` integer NOT NULL,
	`title` text NOT NULL,
	`blurb` text NOT NULL,
	`color` text NOT NULL,
	`match` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `shelves_position_unique` ON `shelves` (`position`);--> statement-breakpoint
CREATE TABLE `sources` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`role` text NOT NULL,
	`language` text NOT NULL,
	`url` text NOT NULL,
	`edition` text,
	`rights` text,
	`text_hash` text,
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "sources_role" CHECK("sources"."role" in ('original', 'relay')),
	CONSTRAINT "sources_text_hash" CHECK(length("sources"."text_hash") = 64 and "sources"."text_hash" not glob '*[^0-9a-f]*')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sources_work_role_unique` ON `sources` (`work`,`role`);--> statement-breakpoint
CREATE TABLE `work_authors` (
	`work` text NOT NULL,
	`author` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`work`, `author`),
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author`) REFERENCES `authors`(`name`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `work_authors_work_position_unique` ON `work_authors` (`work`,`position`);--> statement-breakpoint
CREATE TABLE `work_genres` (
	`work` text NOT NULL,
	`genre` text NOT NULL,
	`position` integer NOT NULL,
	PRIMARY KEY(`work`, `genre`),
	FOREIGN KEY (`work`) REFERENCES `works`(`slug`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`genre`) REFERENCES `genres`(`name`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `work_genres_work_position_unique` ON `work_genres` (`work`,`position`);--> statement-breakpoint
CREATE TABLE `works` (
	`slug` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`original` text NOT NULL,
	`byline` text NOT NULL,
	`byline_original` text NOT NULL,
	`year` text NOT NULL,
	`blurb` text NOT NULL,
	`color` text NOT NULL,
	`added_at` text NOT NULL,
	CONSTRAINT "works_kind" CHECK("works"."kind" in ('story', 'novel', 'collection', 'book'))
);
