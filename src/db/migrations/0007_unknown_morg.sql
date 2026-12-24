CREATE TABLE `owner_approvals` (
	`id` text PRIMARY KEY NOT NULL,
	`work` text NOT NULL,
	`chapter` integer NOT NULL,
	`session` text NOT NULL,
	`source_hash` text NOT NULL,
	`text_hash` text NOT NULL,
	`reason` text NOT NULL,
	`at` text NOT NULL,
	FOREIGN KEY (`work`,`chapter`) REFERENCES `chapters`(`work`,`number`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "owner_approvals_source_hash" CHECK(length("owner_approvals"."source_hash") = 64 and "owner_approvals"."source_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "owner_approvals_text_hash" CHECK(length("owner_approvals"."text_hash") = 64 and "owner_approvals"."text_hash" not glob '*[^0-9a-f]*'),
	CONSTRAINT "owner_approvals_reason" CHECK(length(trim("owner_approvals"."reason")) > 0)
);
