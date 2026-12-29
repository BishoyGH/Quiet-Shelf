// The database that sessions work on is in Cloudflare D1. `--db d1` names it, and a path names a local file.
export const DB = 'd1';
// The build's own copy of it, made again at the start of each build (src/loaders/sqlite.ts).
export const LOCAL = 'data/build.sqlite';
// The snapshot of the text that git holds.
export const DUMP = 'data/dump';

// Not secrets: they are of no use without a sign-in to the account.
export const D1_ACCOUNT = '6b312c5d5f11283c33d6c454926e49d7';
export const D1_DATABASE = 'b244f4a8-f33f-478b-81fa-884cc14731c4';
