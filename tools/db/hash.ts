import { createHash } from 'node:crypto';

export const normalise = (text: string) => text.replace(/\r\n?/g, '\n');
// SHA-256 of the text after normalising line endings (see "Data model" in TASKS.md).
export const hashText = (text: string) => createHash('sha256').update(normalise(text), 'utf8').digest('hex');
