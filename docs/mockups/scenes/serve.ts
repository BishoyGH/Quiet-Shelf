// bun docs/mockups/scenes/serve.ts, then http://127.0.0.1:4599/ (/covers and /phone are extra pages).
// Serves the existing dist/ read-only, with the mockup's style and script added to every page.
const here = import.meta.dir, root = here + '/../../..', dist = root + '/dist';
const live = await Bun.build({ entrypoints: [here + '/engine/live.ts'], minify: true });
Bun.serve({ port: 4599, hostname: '127.0.0.1', async fetch(req) {
  let p = decodeURIComponent(new URL(req.url).pathname);
  if (p.includes('..') || p === '/sw.js') return new Response('', { status: 404 });
  if (p === '/covers') return new Response(Bun.file(here + '/covers.html'));
  if (p.startsWith('/images/covers/')) return new Response(Bun.file(root + '/public' + p));
  if (p === '/phone') return new Response(Bun.file(here + '/phone.html'));
  if (p === '/mock.live.js') return new Response(live.outputs[0]);
  if (p.startsWith('/mock.')) return new Response(Bun.file(here + p), { headers: { 'cache-control': 'no-store' } });
  if (p.endsWith('/')) p += 'index.html';
  let f = Bun.file(dist + p), status = 200;
  if (!(await f.exists())) { f = Bun.file(dist + '/404.html'); status = 404; }
  if (!f.name!.endsWith('.html')) return new Response(f);
  const html = (await f.text()).replace('</head>', '<link rel="stylesheet" href="/mock.css"></head>').replace('</body>', '<script src="/mock.js"></script><script src="/mock.live.js"></script></body>');
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
} });
