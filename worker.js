// Pionz Store - Cloudflare Pages (advanced mode). Butuh: binding D1 "DB", secret SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD.
const E = new TextEncoder(), NOW = () => Date.now();
const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const b64u = s => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', E.encode(s)));
const eq = (a, b) => { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return !r };
async function pbk(pw, salt, it) { const k = await crypto.subtle.importKey('raw', E.encode(pw), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: E.encode(salt), iterations: it }, k, 256)) }
async function mkHash(env, pw) { const it = +env.PBKDF2_ITER || 100000, s = rnd(12); return `${it}$${s}$${await pbk(pw, s, it)}` }
async function chkHash(pw, st) { const [it, s, h] = String(st || '').split('$'); return !!h && eq(await pbk(pw, s, +it), h) }
async function sign(env, s) { const k = await crypto.subtle.importKey('raw', E.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, E.encode(s))) }
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT)',
  'CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT,role TEXT,active INTEGER DEFAULT 1,hash TEXT)',
  'CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY,data TEXT)',
  'CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,tok TEXT,n TEXT,w TEXT,t TEXT,pk TEXT,est TEXT,base INTEGER,addon INTEGER,code INTEGER,total INTEGER,pay TEXT,st INTEGER,dead INTEGER DEFAULT 0,rej TEXT,proof TEXT,proof_img TEXT,iph TEXT,at INTEGER,up INTEGER,exp INTEGER)',
  'CREATE TABLE IF NOT EXISTS blocked(w TEXT PRIMARY KEY,n INTEGER,until INTEGER)',
  'CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY,n INTEGER,until INTEGER)'];
let ready; const init = env => (ready ??= env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e }));
const q = (env, s, ...a) => env.DB.prepare(s).bind(...a);
const getDB = async env => { const r = await q(env, "SELECT v FROM kv WHERE k='db'").first(); return r ? JSON.parse(r.v) : null };
const pub = (o, img) => ({ id: o.id, tok: o.tok, n: o.n, w: o.w, t: o.t, pk: o.pk, est: o.est, base: o.base, as: o.addon, code: o.code, total: o.total, pay: o.pay, st: o.st, dead: o.dead || undefined, rej: o.rej || undefined, proof: o.proof || undefined, proofImg: img ? o.proof_img || undefined : undefined, at: o.at, up: o.up, exp: o.exp });

async function whoami(req, env) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)pnz_s=([^;]+)/); if (!m) return null;
  const [p, sg] = m[1].split('.'); if (!p || !sg || !eq(await sign(env, p), sg)) return null;
  let d; try { d = JSON.parse(atob(p.replace(/-/g, '+').replace(/_/g, '/'))) } catch { return null }
  if (!d.x || d.x < NOW()) return null;
  const u = await q(env, 'SELECT email,name,role FROM users WHERE email=? AND active=1', d.e).first(); return u || null;
}
const cookie = (v, age) => `pnz_s=${v}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`;

async function login(req, env) {
  const tk = 'l:' + await sha(req.headers.get('cf-connecting-ip') || 'x'), t = await q(env, 'SELECT n,until FROM tries WHERE k=?', tk).first();
  if (t && t.until > NOW()) return J({ msg: 'Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((t.until - NOW()) / 6e4) + ' menit.' }, 429);
  const b = await req.json().catch(() => ({})), e = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
  let u = await q(env, 'SELECT * FROM users WHERE email=?', e).first();
  if (!u && e && env.ADMIN_EMAIL && e === env.ADMIN_EMAIL.trim().toLowerCase() && !(await q(env, 'SELECT 1 x FROM users').first()) && pw === env.ADMIN_PASSWORD) {
    await q(env, 'INSERT INTO users(email,name,role,active,hash) VALUES(?,?,?,1,?)', e, 'Super Admin', 'Super Admin', await mkHash(env, pw)).run();
    u = await q(env, 'SELECT * FROM users WHERE email=?', e).first();
  }
  if (!u || !u.active || !(await chkHash(pw, u.hash))) {
    const n = (t ? t.n : 0) + 1, lock = n >= 5;
    await q(env, 'INSERT INTO tries(k,n,until) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET n=excluded.n,until=excluded.until', tk, lock ? 0 : n, lock ? NOW() + 9e5 : 0).run();
    return J({ msg: lock ? 'Terlalu banyak percobaan. Dikunci 15 menit.' : `Email atau password salah (${n}/5).` }, 401);
  }
  await q(env, 'DELETE FROM tries WHERE k=?', tk).run();
  const p = b64u(JSON.stringify({ e, x: NOW() + 6048e5 }));
  return J({ ok: 1 }, 200, { 'set-cookie': cookie(p + '.' + await sign(env, p), 604800) });
}

async function sweep(env) {
  const now = NOW(), r = await q(env, "SELECT id,w FROM orders WHERE pay='Belum dibayar' AND dead=0 AND exp<?", now).all();
  for (const o of r.results) await env.DB.batch([
    q(env, "UPDATE orders SET dead=1,pay='Kedaluwarsa',st=-1,up=? WHERE id=?", now, o.id),
    q(env, 'INSERT INTO blocked(w,n,until) VALUES(?,1,0) ON CONFLICT(w) DO UPDATE SET n=n+1,until=CASE WHEN n+1>=2 THEN ? ELSE until END', o.w, now + 864e5)]);
}

async function newOrder(req, env) {
  const b = await req.json().catch(() => ({})), n = String(b.n || '').trim().slice(0, 80), t = String(b.t || '').trim().slice(0, 600), w = String(b.w || '').replace(/\D/g, '');
  if (b.hp || !n || !t || !/^628\d{7,12}$/.test(w)) return J({ msg: 'Data pesanan tidak valid' }, 400);
  await sweep(env);
  const now = NOW(), iph = await sha('i:' + (req.headers.get('cf-connecting-ip') || '') + (req.headers.get('user-agent') || ''));
  const bl = await q(env, 'SELECT until FROM blocked WHERE w=?', w).first();
  if (bl && bl.until > now) return J({ msg: 'Nomor ini diblokir sementara karena pesanan sebelumnya tidak dibayar. Coba lagi nanti atau hubungi admin.' }, 403);
  if (await q(env, "SELECT 1 x FROM orders WHERE pay='Belum dibayar' AND dead=0 AND (w=? OR iph=?)", w, iph).first()) return J({ msg: 'Masih ada pesanan yang belum dibayar. Selesaikan atau tunggu kedaluwarsa dulu.' }, 409);
  if ((await q(env, 'SELECT COUNT(*) c FROM orders WHERE at>? AND (w=? OR iph=?)', now - 36e5, w, iph).first()).c >= 3) return J({ msg: 'Terlalu banyak pesanan. Coba lagi nanti.' }, 429);
  const db = (await getDB(env)) || {}, pk = (db.packages || []).find(x => x.t === b.pk), ads = db.addons || [];
  const base = pk && +pk.p > 0 ? +pk.p : Math.max(0, Math.min(+b.base || 0, 1e6));
  const addon = ads.length ? (Array.isArray(b.ad) ? b.ad : []).reduce((s, id) => s + (+(ads.find(a => a.id === id) || {}).p || 0), 0) : Math.max(0, Math.min(+b.as || 0, 5e5));
  const code = 100 + crypto.getRandomValues(new Uint32Array(1))[0] % 900, o = { id: 'PNZ-' + rnd(3).toUpperCase(), tok: rnd(24), n, w, t, pk: String(b.pk || '').slice(0, 80), est: String(b.est || '').slice(0, 40), base, addon, code, total: base + addon + code, pay: 'Belum dibayar', st: 0, dead: 0, iph, at: now, up: now, exp: now + 9e5 };
  await q(env, 'INSERT INTO orders(id,tok,n,w,t,pk,est,base,addon,code,total,pay,st,dead,iph,at,up,exp) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', o.id, o.tok, o.n, o.w, o.t, o.pk, o.est, o.base, o.addon, o.code, o.total, o.pay, o.st, 0, o.iph, o.at, o.up, o.exp).run();
  return J({ ok: 1, order: pub(o) });
}

async function strip(o, acc) {
  if (typeof o === 'string') { if (o.length > 800 && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(o)) { const id = (await sha(o)).slice(0, 32); acc.set(id, o); return '/api/media/' + id } return o }
  if (Array.isArray(o)) { const r = []; for (const x of o) r.push(await strip(x, acc)); return r }
  if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = await strip(o[k], acc); return r }
  return o;
}

async function admin(req, env, u, p, me) {
  const m = req.method;
  if (p === '/api/admin/db' && m === 'GET') return J({ db: await getDB(env), email: me.email, name: me.name, role: me.role });
  if (p === '/api/admin/db' && m === 'PUT') {
    const raw = await req.json().catch(() => null); if (!raw || !raw.settings) return J({ msg: 'Data tidak valid' }, 400);
    const old = await getDB(env), acc = new Map(), d = await strip(raw, acc); delete d.auth;
    d.users = (d.users || []).map(x => ({ id: x.id, n: x.n, e: x.e, role: x.role, on: x.on, last: x.last }));
    if (me.role !== 'Super Admin') d.users = old ? old.users : d.users;
    else {
      const keep = new Set(d.users.map(x => String(x.e).toLowerCase())); keep.add(me.email);
      for (const r of (await q(env, 'SELECT email FROM users').all()).results) if (!keep.has(r.email)) await q(env, 'DELETE FROM users WHERE email=?', r.email).run();
      for (const x of d.users) await q(env, 'UPDATE users SET name=?,role=?,active=? WHERE email=? AND email<>?', x.n, x.role, x.on ? 1 : 0, String(x.e).toLowerCase(), me.email).run();
    }
    const s = JSON.stringify(d); if (s.length > 1.9e6) return J({ msg: 'Data terlalu besar (maks ~2 MB tanpa foto). Hapus data lama.' }, 413);
    for (const [id, data] of acc) await q(env, 'INSERT OR IGNORE INTO media(id,data) VALUES(?,?)', id, data).run();
    await q(env, "INSERT INTO kv(k,v) VALUES('db',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", s).run();
    return J({ ok: 1 });
  }
  if (p === '/api/admin/orders' && m === 'GET') { await sweep(env); return J((await q(env, 'SELECT * FROM orders ORDER BY at DESC LIMIT 300').all()).results.map(o => pub(o, 1))) }
  let x = p.match(/^\/api\/admin\/orders\/([\w-]+)$/);
  if (x && m === 'POST') {
    const b = await req.json().catch(() => ({})), st = Math.trunc(+b.st);
    if (!['Belum dibayar', 'Menunggu verifikasi', 'Lunas', 'Kedaluwarsa', 'Ditolak'].includes(b.pay) || !(st >= -1 && st <= 3)) return J({ msg: 'Data tidak valid' }, 400);
    await q(env, 'UPDATE orders SET pay=?,st=?,rej=?,up=? WHERE id=?', b.pay, st, b.rej ? String(b.rej).slice(0, 200) : null, NOW(), x[1]).run(); return J({ ok: 1 });
  }
  if (p === '/api/admin/password' && m === 'POST') {
    const b = await req.json().catch(() => ({})), r = await q(env, 'SELECT hash FROM users WHERE email=?', me.email).first();
    if (!(await chkHash(String(b.old || ''), r.hash))) return J({ msg: 'Password sekarang salah' }, 403);
    if (String(b.pass || '').length < 8) return J({ msg: 'Password baru minimal 8 karakter' }, 400);
    await q(env, 'UPDATE users SET hash=? WHERE email=?', await mkHash(env, b.pass), me.email).run(); return J({ ok: 1 });
  }
  if (p === '/api/admin/user' && m === 'POST') {
    if (me.role !== 'Super Admin') return J({ msg: 'Hanya Super Admin' }, 403);
    const b = await req.json().catch(() => ({})), e = String(b.e || '').trim().toLowerCase(); if (!e) return J({ msg: 'Email kosong' }, 400);
    const ex = await q(env, 'SELECT email FROM users WHERE email=?', e).first();
    if (!ex && String(b.pass || '').length < 8) return J({ msg: 'Password minimal 8 karakter' }, 400);
    if (!ex) await q(env, 'INSERT INTO users(email,name,role,active,hash) VALUES(?,?,?,?,?)', e, b.n || e, b.role || 'Staf', b.on === false ? 0 : 1, await mkHash(env, b.pass)).run();
    else if (b.pass) { if (String(b.pass).length < 8) return J({ msg: 'Password minimal 8 karakter' }, 400); await q(env, 'UPDATE users SET hash=? WHERE email=?', await mkHash(env, b.pass), e).run() }
    return J({ ok: 1 });
  }
  return J({ msg: 'Tidak ditemukan' }, 404);
}

async function route(req, env, u) {
  const p = u.pathname, m = req.method;
  if (m !== 'GET' && m !== 'HEAD') { const o = req.headers.get('origin'); if ((o && o !== u.origin) || req.headers.get('x-pnz') !== '1') return J({ msg: 'Permintaan ditolak' }, 403) }
  if (p === '/api/login' && m === 'POST') return login(req, env);
  if (p === '/api/logout' && m === 'POST') return J({ ok: 1 }, 200, { 'set-cookie': cookie('', 0) });
  if (p === '/api/site' && m === 'GET') {
    const d = await getDB(env); if (!d) return J(null, 200, { 'cache-control': 'public, max-age=15' });
    for (const k of ['users', 'auth', 'log', 'orders', 'reports', 'blocked']) delete d[k];
    d.contacts = (d.contacts || []).filter(c => c.ap === 'Aktif' && !c.bl); d.accounts = (d.accounts || []).filter(a => a.s !== 'Draft');
    return J(d, 200, { 'cache-control': 'public, max-age=15' });
  }
  let x = p.match(/^\/api\/media\/([0-9a-f]{32})$/);
  if (x && m === 'GET') {
    const r = await q(env, 'SELECT data FROM media WHERE id=?', x[1]).first(); if (!r) return new Response('Not found', { status: 404 });
    const [h, b] = r.data.split(','), bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
    return new Response(a, { headers: { 'content-type': h.slice(5).split(';')[0], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
  }
  if (p === '/api/orders' && m === 'POST') return newOrder(req, env);
  x = p.match(/^\/api\/orders\/(PNZ-[0-9A-F]{6})(\/proof)?$/);
  if (x && !x[2] && m === 'GET') {
    await sweep(env); const o = await q(env, 'SELECT * FROM orders WHERE id=? AND tok=?', x[1], u.searchParams.get('tok') || '-').first();
    return o ? J(pub(o)) : J({ msg: 'Pesanan tidak ditemukan' }, 404);
  }
  if (x && x[2] && m === 'POST') {
    const b = await req.json().catch(() => ({})), img = String(b.img || ''); await sweep(env);
    const o = await q(env, 'SELECT * FROM orders WHERE id=? AND tok=?', x[1], String(b.tok || '-')).first();
    if (!o) return J({ msg: 'Pesanan tidak ditemukan' }, 404);
    if (o.pay !== 'Belum dibayar' || o.dead || o.exp < NOW()) return J({ msg: 'Pesanan sudah tidak bisa dibayar' }, 409);
    if (!/^data:image\/(png|jpe?g|webp);base64,/.test(img) || img.length > 1.5e6) return J({ msg: 'Bukti harus gambar (maks ~1 MB setelah dikecilkan)' }, 400);
    await q(env, "UPDATE orders SET proof=?,proof_img=?,pay='Menunggu verifikasi',up=? WHERE id=?", String(b.name || 'bukti').slice(0, 100), img, NOW(), o.id).run(); return J({ ok: 1 });
  }
  if (p.startsWith('/api/admin/')) { const me = await whoami(req, env); if (!me) return J({ msg: 'Belum login' }, 401); return admin(req, env, u, p, me) }
  return J({ msg: 'Tidak ditemukan' }, 404);
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (!env.DB || !env.SESSION_SECRET) return J({ msg: 'Server belum dikonfigurasi: binding DB dan SESSION_SECRET.' }, 500);
    try { await init(env); return await route(req, env, u) } catch (e) { console.error(e); return J({ msg: 'Kesalahan server' }, 500) }
  }
};
