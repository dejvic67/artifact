// Serves the few files that build.mjs had to split. Everything else goes out without this code.
import big from './big-files.json';

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    if (url.pathname === '/') return env.ASSETS.fetch(new Request(new URL('/index.html', url), request));
    if (!Object.hasOwn(big.sizes, url.pathname)) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});

    const size = big.sizes[url.pathname];
    const headers = {'Content-Type': 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache'};
    let from = 0, to = size - 1, status = 200;
    // The apps continue an interrupted download with "bytes=N-". Other forms of a range may be ignored.
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    if (range) {
      from = Number(range[1]);
      if (range[2]) to = Math.min(to, Number(range[2]));
      if (from > to) return new Response(null, {status: 416, headers: {...headers, 'Content-Range': `bytes */${size}`}});
      status = 206;
      headers['Content-Range'] = `bytes ${from}-${to}/${size}`;
    }
    headers['Content-Length'] = String(to - from + 1);
    if (request.method === 'HEAD') return new Response(null, {status, headers});

    const {readable, writable} = new FixedLengthStream(to - from + 1);
    context.waitUntil(send(url, env, from, to, writable));
    return new Response(readable, {status, headers});
  },
};

async function send(url, env, from, to, writable) {
  try {
    for (let i = Math.floor(from / big.part); i * big.part <= to; i++) {
      const start = i * big.part;
      const part = await env.ASSETS.fetch(new URL(`/parts${url.pathname}/${i}`, url));
      if (!part.ok) throw new Error(`Part ${i}: ${part.status}`);
      if (from <= start && to >= start + big.part - 1) {
        await part.body.pipeTo(writable, {preventClose: true});
        continue;
      }
      const bytes = new Uint8Array(await part.arrayBuffer()).subarray(Math.max(0, from - start), to - start + 1);
      const writer = writable.getWriter();
      await writer.write(bytes);
      writer.releaseLock();
    }
    await writable.close();
  } catch (e) {
    // The visitor sees an incomplete download, never a complete one with wrong content.
    await writable.abort(e).catch(() => {});
  }
}
