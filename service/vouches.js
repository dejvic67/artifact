// Cloudflare Worker that stores vouches and account pictures in the D1 database bound as DB.
// People log in with their Artifact account at Keygen; this service never sees a password, only a
// token, and asks Keygen whose it is.
const KEYGEN = 'https://api.keygen.sh/v1/accounts/44ac0de7-42af-4b14-9ce9-8bb62f657517';
// The second one is the old address; remove it once nobody opens the site there.
const SITES = ['https://artifact.artifact-apps.workers.dev', 'https://dejvic67.github.io'];
const APPS = ['control-panel', 'tweaks'];
const PAGE = 20;
const NICKNAME = /^(?=.{3,20}@)([a-z0-9]+(?:[._-][a-z0-9]+)*)@artifact\.invalid$/;
const LINK = /https?:|www\.|discord\.gg|\b[a-z0-9-]+\.(com|net|org|gg|io|me|ru|xyz|cz|shop|link)\b/i;

const TABLES = [`CREATE TABLE IF NOT EXISTS vouches (
  user_id TEXT NOT NULL, app TEXT NOT NULL, nickname TEXT NOT NULL, stars INTEGER NOT NULL,
  text TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL, PRIMARY KEY (user_id, app))`,
  // The picture's address uses its own random id, so nobody learns the account's id from it.
  `CREATE TABLE IF NOT EXISTS pictures (user_id TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, jpeg BLOB NOT NULL)`,
  // Who may delete any vouch, by account id. A claim is the SHA-256 of a one-time code we give that person.
  `CREATE TABLE IF NOT EXISTS admins (user_id TEXT PRIMARY KEY)`,
  `CREATE TABLE IF NOT EXISTS claims (hash TEXT PRIMARY KEY)`];
const PICTURE_BYTES = 60000;

// Slurs that no word contains by accident are found even when split or written with digits, others only as whole words.
const HATE = /nigg(er|a|uh|r)|faggot|hitler|whitepower|buzerant/;
const HATE_WORD = /^(nigers|kikes?|gooks?|spics?|fags?|coons?|wetbacks?|trann(y|ies)|negr(a|u|i|y|um|ech|ove|ovi|em|ak|aci)?|cmoud(a|i|y|u|um|ove)?|buzn(a|y|e|u|o|ou))$/;
const DIGITS = {0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i'};
const hateful = text => {
  const plain = text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[013457@$!]/g, c => DIGITS[c]).replace(/([a-z])\1{2,}/g, '$1$1');
  return HATE.test(plain.replace(/[^a-z]/g, '').replace(/([a-z])\1{2,}/g, '$1$1')) || plain.split(/[^a-z]+/).some(w => HATE_WORD.test(w));
};

const reply = (status, body) => new Response(JSON.stringify(body), {status, headers: {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Access-Control-Allow-Origin': SITES[0],
  'Vary': 'Origin',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Max-Age': '86400',
}});

/** The person a token belongs to, or null. */
async function whoIs(request) {
  const token = request.headers.get('Authorization');
  if (!/^Bearer [\w.-]{20,300}$/.test(token ?? '')) return null;
  const answer = await fetch(KEYGEN + '/me', {headers: {Authorization: token, Accept: 'application/vnd.api+json'}});
  if (answer.status >= 500 || answer.status === 429) throw new Error('Keygen ' + answer.status);
  if (!answer.ok) return null;
  const {data} = await answer.json();
  const nickname = NICKNAME.exec(data?.attributes?.email ?? '')?.[1];
  return data?.type === 'users' && data.attributes.status !== 'BANNED' && nickname ? {id: data.id, nickname} : null;
}

async function handle(request, db) {
  const url = new URL(request.url), method = request.method;
  if (method === 'OPTIONS') return reply(200, {});
  await db.batch(TABLES.map(t => db.prepare(t)));

  if (url.pathname === '/vouches' && method === 'GET') {
    const page = Math.min(Math.max(parseInt(url.searchParams.get('page')) || 0, 0), 1000);
    const [list, sum] = await db.batch([
      db.prepare('SELECT nickname, app, stars, text, created, pictures.id AS picture FROM vouches LEFT JOIN pictures USING (user_id) ORDER BY created DESC, user_id, app LIMIT ? OFFSET ?').bind(PAGE + 1, page * PAGE),
      db.prepare('SELECT COUNT(*) AS total, AVG(stars) AS average FROM vouches'),
    ]);
    return reply(200, {vouches: list.results.slice(0, PAGE), more: list.results.length > PAGE, ...sum.results[0]});
  }

  // The website and the apps ask before they create or rename an account.
  if (url.pathname === '/nickname' && method === 'GET')
    return reply(200, {allowed: !hateful(url.searchParams.get('name') ?? '')});

  const picture = /^\/pictures\/([0-9a-f-]{36})$/.exec(url.pathname)?.[1];
  if (picture && method === 'GET') {
    const found = await db.prepare('SELECT jpeg FROM pictures WHERE id = ?').bind(picture).first();
    return found ? new Response(new Uint8Array(found.jpeg), {headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
    }}) : reply(404, {error: 'NOT_FOUND'});
  }

  if (!['/vouches', '/admin', '/mine', '/me', '/me/picture'].includes(url.pathname)) return reply(404, {error: 'NOT_FOUND'});
  const person = await whoIs(request);
  if (!person) return reply(401, {error: 'LOGIN'});

  const isAdmin = async () => !!await db.prepare('SELECT 1 FROM admins WHERE user_id = ?').bind(person.id).first();
  if (url.pathname === '/vouches') {
    if (method !== 'DELETE') return reply(405, {error: 'NOT_FOUND'});
    if (!await isAdmin()) return reply(403, {error: 'ADMIN'});
    const [app, nickname, created] = ['app', 'nickname', 'created'].map(k => url.searchParams.get(k) ?? '');
    const done = await db.prepare('DELETE FROM vouches WHERE app = ? AND nickname = ? AND created = ?').bind(app, nickname, created).run();
    return reply(200, {deleted: done.meta.changes});
  }

  if (url.pathname === '/admin') {
    if (method !== 'PUT') return reply(405, {error: 'NOT_FOUND'});
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode((await request.text()).slice(0, 200)));
    const hash = [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
    const used = await db.prepare('DELETE FROM claims WHERE hash = ?').bind(hash).run();
    if (!used.meta.changes) return reply(403, {error: 'ADMIN'});
    await db.prepare('INSERT OR IGNORE INTO admins (user_id) VALUES (?)').bind(person.id).run();
    return reply(200, {admin: true});
  }

  if (url.pathname === '/me/picture') {
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM pictures WHERE user_id = ?').bind(person.id).run();
      return reply(200, {picture: null});
    }
    if (method !== 'PUT') return reply(405, {error: 'NOT_FOUND'});
    if (+request.headers.get('Content-Length') > PICTURE_BYTES) return reply(400, {error: 'PICTURE'});
    const jpeg = new Uint8Array(await request.arrayBuffer());
    if (jpeg.length > PICTURE_BYTES || jpeg[0] !== 0xff || jpeg[1] !== 0xd8 || jpeg[2] !== 0xff) return reply(400, {error: 'PICTURE'});
    const id = crypto.randomUUID();
    await db.prepare('INSERT INTO pictures (user_id, id, jpeg) VALUES (?, ?, ?) ON CONFLICT (user_id) DO UPDATE SET id = excluded.id, jpeg = excluded.jpeg')
      .bind(person.id, id, jpeg.buffer).run();
    return reply(200, {picture: id});
  }

  if (url.pathname === '/me') {
    // Deletes everything this service keeps about the person.
    if (method === 'DELETE') {
      await db.batch(['vouches', 'pictures', 'admins'].map(t => db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(person.id)));
      return reply(200, {});
    }
    // Called after a change of nickname too, so that older vouches show the new one.
    if (method === 'PUT') {
      await db.prepare('UPDATE vouches SET nickname = ? WHERE user_id = ?').bind(person.nickname, person.id).run();
      return reply(200, {});
    }
    if (method !== 'GET') return reply(405, {error: 'NOT_FOUND'});
    const own = await db.prepare('SELECT id FROM pictures WHERE user_id = ?').bind(person.id).first();
    return reply(200, {nickname: person.nickname, picture: own?.id ?? null, admin: await isAdmin()});
  }

  if (method === 'GET') {
    const mine = await db.prepare('SELECT app, stars, text FROM vouches WHERE user_id = ?').bind(person.id).all();
    return reply(200, {vouches: mine.results});
  }

  if (method === 'DELETE') {
    await db.prepare('DELETE FROM vouches WHERE user_id = ? AND app = ?').bind(person.id, url.searchParams.get('app') ?? '').run();
    return reply(200, {});
  }

  if (method === 'PUT') {
    const body = await request.text();
    let vouch = null;
    try { vouch = body.length < 5000 ? JSON.parse(body) : null; } catch { /* answered below */ }
    if (!vouch || !APPS.includes(vouch.app) || ![1, 2, 3, 4, 5].includes(vouch.stars) || typeof vouch.text !== 'string')
      return reply(400, {error: 'INVALID'});
    const text = vouch.text.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();
    if (text.length < 10 || text.length > 500) return reply(400, {error: 'LENGTH'});
    if (LINK.test(text)) return reply(400, {error: 'LINK'});
    if (hateful(text)) return reply(400, {error: 'HATE'});
    if (hateful(person.nickname)) return reply(400, {error: 'NICKNAME'});
    const now = new Date().toISOString();
    // One vouch per person and app; writing again changes it.
    await db.prepare(`INSERT INTO vouches (user_id, app, nickname, stars, text, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (user_id, app) DO UPDATE SET nickname = excluded.nickname, stars = excluded.stars, text = excluded.text, updated = excluded.updated`)
      .bind(person.id, vouch.app, person.nickname, vouch.stars, text, now, now).run();
    return reply(200, {});
  }

  return reply(405, {error: 'NOT_FOUND'});
}

export default {
  async fetch(request, env) {
    let answer;
    try {
      answer = await handle(request, env.DB);
    } catch (e) {
      console.error(e);
      answer = reply(503, {error: 'UNAVAILABLE'});
    }
    const origin = request.headers.get('Origin');
    if (SITES.includes(origin) && answer.headers.has('Access-Control-Allow-Origin')) answer.headers.set('Access-Control-Allow-Origin', origin);
    return answer;
  },
};
