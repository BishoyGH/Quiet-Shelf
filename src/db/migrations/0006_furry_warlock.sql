-- Written by hand: drizzle-kit rebuilds the table and copies the new columns from the old one, which has none.
ALTER TABLE `works` ADD `batch` text CONSTRAINT "works_batch" CHECK("batch" glob 'B[0-9][0-9]');--> statement-breakpoint
ALTER TABLE `works` ADD `evidence` text CONSTRAINT "works_evidence" CHECK("evidence" in ('line by line', 'partial', 'structural', 'draft only', 'no report'));--> statement-breakpoint
CREATE INDEX `alignments_chapter` ON `alignments` (`work`,`chapter`);
