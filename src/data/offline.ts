// Offline downloading, shared by SaveBook (one book) and DownloadAll (the whole library).
// The library list is dist/offline-manifest.json, written by scripts/build-sw.ts.
const BOOKS = 'qs-books';
const PAGES = 'qs-pages';
const ASSETS = 'qs-assets';
const STATE = '/offline-state.json'; // an entry inside qs-books, so it cannot outlive the pages

export interface Item {
  url: string;
  hash: string;
  bytes: number;
  gz?: number;
  work?: string;
}
export interface Manifest {
  pages: Item[];
  images: Item[];
  assets: string[];
}
interface State {
  hashes: Record<string, string>;
  bytes: Record<string, number>;
}

export async function fetchManifest(): Promise<Manifest> {
  const res = await fetch('/offline-manifest.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

const path = (u: string) => new URL(u, location.origin).pathname;
const keySet = async (c: Cache) => new Set((await c.keys()).map((r) => path(r.url)));

async function readState(books: Cache): Promise<State> {
  try {
    const hit = await books.match(STATE);
    if (hit) return await hit.json();
  } catch {}
  return { hashes: {}, bytes: {} };
}
const writeState = (books: Cache, s: State) => books.put(STATE, new Response(JSON.stringify(s)));

// What is saved now, and what a download would still fetch.
export async function plan(m: Manifest, images: boolean) {
  const books = (await caches.has(BOOKS)) ? await caches.open(BOOKS) : null;
  const [state, inBooks, inAssets] = await Promise.all([
    books ? readState(books) : ({ hashes: {}, bytes: {} } as State),
    books ? keySet(books) : new Set<string>(),
    caches.open(ASSETS).then(keySet),
  ]);
  const missing = (have: Set<string>) => (i: Item) => !have.has(path(i.url)) || state.hashes[i.url] !== i.hash;
  const listed = new Set([...m.pages, ...m.images].map((i) => i.url));
  return {
    pages: m.pages.filter(missing(inBooks)),
    images: images ? m.images.filter(missing(inAssets)) : [],
    stale: Object.keys(state.hashes).filter((u) => !listed.has(u)),
  };
}

export async function savedInfo() {
  if (!(await caches.has(BOOKS))) return { count: 0, bytes: 0 };
  const state = await readState(await caches.open(BOOKS));
  const sizes = Object.values(state.bytes);
  return { count: sizes.length, bytes: sizes.reduce((n, b) => n + b, 0) };
}

export async function savePage(cache: Cache, url: string) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(String(res.status));
  await cache.put(url, res);
}

export const isQuota = (e: unknown) => (e as Error)?.name === 'QuotaExceededError';

// Runs `job` over the items a few at a time, retrying each once. Stops on a full disk or abort.
export async function runQueue<T>(
  items: T[],
  job: (item: T) => Promise<void>,
  {
    parallel = 6,
    signal,
    onStep,
  }: { parallel?: number; signal?: AbortSignal; onStep?: (item: T, ok: boolean) => void | Promise<void> } = {},
) {
  const queue = items.slice();
  let failed = 0,
    full = false;
  async function worker() {
    while (queue.length && !full && !signal?.aborted) {
      const item = queue.shift()!;
      let ok = false;
      for (let tries = 0; tries < 2 && !ok && !full && !signal?.aborted; tries++) {
        try {
          await job(item);
          ok = true;
        } catch (e) {
          if (isQuota(e)) full = true;
        }
      }
      if (!ok) failed++;
      await onStep?.(item, ok);
    }
  }
  await Promise.all(Array.from({ length: parallel }, worker));
  return { failed, full };
}

export async function download(
  m: Manifest,
  images: boolean,
  signal: AbortSignal,
  onProgress: (done: number, total: number, bytes: number) => void,
) {
  const todo = await plan(m, images);
  const books = await caches.open(BOOKS);
  const assets = await caches.open(ASSETS);
  const opened = await caches.open(PAGES);
  const state = await readState(books);

  // Styles and scripts of this build: the installed worker may still be an older one.
  await runQueue(
    m.assets,
    async (u) => {
      if (!(await caches.match(u))) await savePage(assets, u);
    },
    { signal },
  );

  const items = [
    ...todo.pages.map((i) => ({ ...i, cache: books })),
    ...todo.images.map((i) => ({ ...i, cache: assets })),
  ];
  let done = 0,
    bytes = 0,
    unsaved = 0;
  let writing = Promise.resolve();
  const save = () => (writing = writing.then(() => writeState(books, state)).catch(() => {}));

  const result = await runQueue(
    items,
    async (i) => {
      await savePage(i.cache, i.url);
      // An older copy from a past visit would otherwise be served first when offline.
      if (i.cache === books) await opened.delete(i.url);
    },
    {
      signal,
      onStep: async (i, ok) => {
        done++;
        if (ok) {
          state.hashes[i.url] = i.hash;
          state.bytes[i.url] = i.bytes;
          bytes += i.gz ?? i.bytes;
          if (++unsaved >= 25) {
            unsaved = 0;
            await save();
          }
        }
        onProgress(done, items.length, bytes);
      },
    },
  );

  if (!signal.aborted && !result.full) {
    for (const u of todo.stale) {
      await books.delete(u);
      await assets.delete(u);
      delete state.hashes[u];
      delete state.bytes[u];
    }
  }
  await save();
  return result;
}

// Removes every saved page (including single saved books) and the downloaded illustrations.
export async function removeAll() {
  if (!(await caches.has(BOOKS))) return;
  const state = await readState(await caches.open(BOOKS));
  const assets = await caches.open(ASSETS);
  await Promise.all(
    Object.keys(state.hashes)
      .filter((u) => u.startsWith('/images/'))
      .map((u) => assets.delete(u)),
  );
  await caches.delete(BOOKS);
}
