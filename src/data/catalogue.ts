// The works, from the database, in catalogue order (which settles ties in lists).
import { getCollection } from 'astro:content';

export async function getBooks() {
  const works = await getCollection('works');
  return works.map((w) => w.data).sort((a, b) => a.position - b.position || a.slug.localeCompare(b.slug));
}
