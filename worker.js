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
  'CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,tok TEXT,n TEXT,w TEXT,t TEXT,pk TEXT,est TEXT,base INTEGER,addon INTEGER,code INTEGER,total INTEGER,pay TEXT,st INTEGER,dead INTEGER DEFAULT 0,rej TEXT,proof TEXT,proof_img TEXT,iph TEXT,at INTEGER,up INTEGER,exp INTEGER,fid TEXT,promo TEXT,disc INTEGER DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS blocked(w TEXT PRIMARY KEY,n INTEGER,until INTEGER)',
  'CREATE TABLE IF NOT EXISTS tries(k TEXT PRIMARY KEY,n INTEGER,until INTEGER)',
  'CREATE TABLE IF NOT EXISTS csk(oid TEXT PRIMARY KEY,tx TEXT,qr TEXT)',
  'CREATE TABLE IF NOT EXISTS komplain(id TEXT PRIMARY KEY,oid TEXT,msg TEXT,at INTEGER,done INTEGER DEFAULT 0)',
  'CREATE TABLE IF NOT EXISTS visits(day TEXT,page TEXT,n INTEGER,PRIMARY KEY(day,page))',
  'CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,w TEXT,reason TEXT,cat TEXT,at INTEGER,iph TEXT)'];
const DEF_PK = [1, 2, 3, 4, 5, 6, 7].map(n => ({ id: 'j' + n, t: 'Joki ' + n + ' Hari', days: n, p: n * 5000 })).concat([{ id: 'jb', t: 'Joki Bulanan', days: 30, p: 80000 }]);
const DEF_AD = [{ id: 'd1', p: 5000 }, { id: 'fc', p: 3000 }];
const normW = w => { w = String(w || '').replace(/[\s-]/g, ''); if (w[0] === '+') w = w.slice(1); if (w[0] === '0') w = '62' + w.slice(1); return w };
async function hit(env, key, max, win) {
  const now = NOW(), r = await q(env, 'SELECT n,until FROM tries WHERE k=?', key).first();
  if (r && r.until > now) { if (r.n >= max) return false; await q(env, 'UPDATE tries SET n=n+1 WHERE k=?', key).run(); return true }
  await q(env, 'INSERT INTO tries(k,n,until) VALUES(?,1,?) ON CONFLICT(k) DO UPDATE SET n=1,until=excluded.until', key, now + win).run(); return true;
}
let ready; const init = env => (ready ??= (async () => {
  await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
  // Sekali jalan: logo lama (maskot) diganti logo baru PIONZSTORE NEW ERA (bawaan situs).
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_logo2'").first())) {
    const d = await getDB(env);
    if (d) { d.media = d.media || {}; d.media.logo = null; d.media.wordmark = null; await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run() }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_logo2','1')").run();
  }
  // Sekali jalan: kolom baru untuk produk gratis dan kode promo (aman bila kolom sudah ada).
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_free1'").first())) {
    for (const c of ['fid TEXT', 'promo TEXT', 'disc INTEGER DEFAULT 0']) { try { await q(env, 'ALTER TABLE orders ADD COLUMN ' + c).run() } catch (e) { } }
    const d = await getDB(env);
    if (d) {
      d.freebies = d.freebies || [{ id: 'f1', t: 'Joki Kontak Gratis 1 Hari', kind: 'joki', d: 'Coba layanan push kontak gratis selama 1 hari. Cocok buat yang mau lihat hasilnya dulu.', days: 1, worth: 5000, quota: 20, until: '', feat: 'Tanpa bayar\nSatu klaim per nomor WhatsApp', btn: 'Klaim gratis', link: '', hot: true, on: false }];
      d.promos = d.promos || [];
      d.templates = d.templates || [{ id: 't1', t: 'Pesanan diterima', m: 'Halo {nama}, pesanan {id} ({produk}) sudah kami terima dan masuk antrean. Terima kasih sudah order di Pionz Store!' }, { id: 't2', t: 'Sedang diproses', m: 'Halo {nama}, pesanan {id} ({produk}) sedang kami proses. Mohon ditunggu ya.' }, { id: 't3', t: 'Pesanan selesai', m: 'Halo {nama}, pesanan {id} ({produk}) sudah selesai. Kalau ada kendala, kabari kami ya. Terima kasih!' }, { id: 't4', t: 'Pengingat bayar', m: 'Halo {nama}, pesanan {id} ({produk}) senilai {total} belum dibayar. Selesaikan pembayaran lewat QRIS sebelum waktunya habis ya.' }];
      d.v = Math.max(+d.v || 0, 6);
      await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run();
    }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_free1','1')").run();
  }
  // Sekali jalan: warna dan font tampilan baru, kecuali admin sudah punya tema buatan sendiri.
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_theme3'").first())) {
    const d = await getDB(env);
    if (d) { const th = d.theme || {}; if (!th.preset || th.preset === 'neon') { d.theme = { ...th, ...LAGOON }; await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run() } }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_theme3','1')").run();
  }
  // Sekali jalan: palet baru (lebih netral) untuk situs yang masih memakai tema bawaan.
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_theme4'").first())) {
    const d = await getDB(env);
    if (d) { const th = d.theme || {}; if (!th.preset || th.preset === 'neon') { d.theme = { ...th, ...NEWPAL, preset: 'neon', radius: 12 }; await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run() } }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_theme4','1')").run();
  }
  // Sekali jalan: menu Laporan dihapus dan banner diarahkan ke halaman utama website.
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_nolap1'").first())) {
    const d = await getDB(env);
    if (d) {
      d.tiles = (d.tiles || []).filter(t => t.link !== '#laporan');
      (d.banners || []).forEach(b => { if (!b.link || b.link === '#joki' || b.link === '#laporan') b.link = 'https://jbpionzstore.web.id/' });
      await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run();
    }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_nolap1','1')").run();
  }
  // Sekali jalan: kembalikan tema situs ke terang (Langit terang).
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_terang1'").first())) {
    const d = await getDB(env);
    if (d) {
      d.theme = { ...(d.theme || {}), ac: '#0b6fe0', acink: '#ffffff', bg: '#eaf4ff', bar: '#ffffff', card: '#ffffff', card2: '#f1f7ff', line: '#d3e4f7', blue: '#2563eb', preset: 'sky' };
      delete d.theme.ink; delete d.theme.mute;
      await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run();
    }
    await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_terang1','1')").run();
  }
  // Sekali jalan: pakai QRIS Wekios. Setelahnya tetap bisa diganti dari admin.
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_qris2'").first())) {
    const d = await getDB(env);
    if (d) {
      (d.media ||= {}).qris = '/qris-wekios.png';
      await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run();
      await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_qris2','1')").run();
    }
  }
  // Sekali jalan: pasang banner baru (banner pertama). Setelahnya tetap bisa diganti dari admin.
  if (!(await q(env, "SELECT 1 x FROM kv WHERE k='mig_banner2'").first())) {
    const d = await getDB(env);
    if (d) {
      const b = (d.banners ||= []);
      if (b[0]) Object.assign(b[0], { img: '/banner-pionz.jpg', on: true }); else b.push({ id: 1, t: 'Selamat datang di Pionz Store', img: '/banner-pionz.jpg', link: 'https://jbpionzstore.web.id/', on: true });
      await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run();
      await q(env, "INSERT OR IGNORE INTO kv(k,v) VALUES('mig_banner2','1')").run();
    }
  }
})().catch(e => { ready = null; throw e }));
const q = (env, s, ...a) => env.DB.prepare(s).bind(...a);
const rupiah = n => 'Rp' + String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const endOf = d => Date.parse(d + 'T23:59:59+07:00'); // batas tanggal 'sampai' = akhir hari WIB
// Tampilan baru (Lagoon). Dipasang sekali, hanya jika admin belum mengubah warna sendiri.
const NEWPAL = { ac: '#3db4f2', acink: '#04111d', bg: '#0a0f1c', bar: '#0d1424', card: '#111a2e', card2: '#172238', line: '#243049', blue: '#5b9cf2' };
const LAGOON = { radius: 12, font: 'Plus Jakarta Sans' }; // hanya bentuk dan huruf; warna tidak diubah
const getDB = async env => { const r = await q(env, "SELECT v FROM kv WHERE k='db'").first(); return r ? JSON.parse(r.v) : null };
const pub = (o, img) => ({ id: o.id, tok: o.tok, n: o.n, w: o.w, t: o.t, pk: o.pk, est: o.est, base: o.base, as: o.addon, code: o.code, total: o.total, pay: o.pay, st: o.st, dead: o.dead || undefined, rej: o.rej || undefined, proof: o.proof || undefined, proofImg: img ? o.proof_img || undefined : undefined, at: o.at, up: o.up, exp: o.exp, disc: o.disc || undefined, promo: o.promo || undefined, fid: o.fid || undefined });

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

const closedMsg = d => { const s = d?.settings || {}; return s.maintenance ? 'Situs sedang pemeliharaan. Silakan coba lagi nanti.' : s.orderClosed ? (s.orderClosedMsg || 'Order sedang ditutup sementara. Silakan coba lagi nanti.') : '' };

async function sweep(env) {
  const rule = (await getDB(env))?.settings || {}, strikes = +rule.strikes || 2, block = (+rule.blockHours || 24) * 36e5;
  const now = NOW(), r = await q(env, "SELECT id,w FROM orders WHERE pay='Belum dibayar' AND dead=0 AND exp<?", now).all();
  for (const o of r.results) await env.DB.batch([
    q(env, "UPDATE orders SET dead=1,pay='Kedaluwarsa',st=-1,up=? WHERE id=?", now, o.id),
    q(env, 'INSERT INTO blocked(w,n,until) VALUES(?,1,0) ON CONFLICT(w) DO UPDATE SET n=n+1,until=CASE WHEN n+1>=? THEN ? ELSE until END', o.w, strikes, now + block)]);
}

function calcSub(db, b) {
  const pk = (db.packages || DEF_PK).find(x => x.t === b.pk && x.on !== false);
  if (!pk || !(+pk.p > 0)) return null;
  const ads = db.addons || DEF_AD, ids = [...new Set(Array.isArray(b.ad) ? b.ad.map(String) : [])];
  const addon = ids.reduce((s, id) => s + (+(ads.find(a => a.id === id && a.on !== false) || {}).p || 0), 0);
  return { pk, base: +pk.p, addon, sub: +pk.p + addon };
}
async function promoCalc(env, db, code, sub, w) {
  const p = (db.promos || []).find(x => String(x.code || '').trim().toUpperCase() === code && x.on !== false);
  if (!p) return { msg: 'Kode promo tidak ditemukan atau sudah tidak aktif.' };
  if (p.until && NOW() > endOf(p.until)) return { msg: 'Kode promo ini sudah berakhir.' };
  if (+p.min > 0 && sub < +p.min) return { msg: 'Kode ini berlaku untuk pesanan minimal ' + rupiah(p.min) + '.' };
  if (+p.max > 0 && (await q(env, 'SELECT COUNT(*) c FROM orders WHERE promo=? AND dead=0 AND st>=0', code).first()).c >= +p.max) return { msg: 'Kuota kode promo ini sudah habis.' };
  if (w && await q(env, 'SELECT 1 x FROM orders WHERE promo=? AND w=? AND dead=0 AND st>=0', code, w).first()) return { msg: 'Kode ini sudah pernah dipakai dengan nomor WhatsApp itu.' };
  let disc = p.type === 'nominal' ? Math.floor(+p.val || 0) : Math.floor(sub * Math.min(Math.max(+p.val || 0, 0), 100) / 100);
  if (p.type !== 'nominal' && +p.cap > 0) disc = Math.min(disc, +p.cap);
  disc = Math.max(0, Math.min(disc, sub - 1000)); // total bayar minimal Rp1.000
  if (!(disc > 0)) return { msg: 'Kode promo tidak berlaku untuk pesanan ini.' };
  return { disc };
}
async function promoCheck(u, env) {
  const code = String(u.searchParams.get('code') || '').trim().toUpperCase().slice(0, 24), w = normW(u.searchParams.get('w'));
  const db = (await getDB(env)) || {}, c = calcSub(db, { pk: u.searchParams.get('pk'), ad: String(u.searchParams.get('ad') || '').split(',').filter(Boolean) });
  if (!code || !c) return J({ msg: 'Pilih paket dan isi kode promo dulu.' }, 400);
  const r = await promoCalc(env, db, code, c.sub, /^628\d{7,12}$/.test(w) ? w : '');
  return r.msg ? J({ msg: r.msg }, 400) : J({ ok: 1, disc: r.disc, total: c.sub - r.disc });
}

async function claimFree(req, env) {
  const b = await req.json().catch(() => ({})), n = String(b.n || '').trim().slice(0, 80), w = normW(b.w);
  const shut = closedMsg(await getDB(env)); if (shut) return J({ msg: shut }, 503);
  if (b.hp || !n || !/^628\d{7,12}$/.test(w)) return J({ msg: 'Data klaim tidak valid' }, 400);
  const ip = req.headers.get('cf-connecting-ip') || '', now = NOW(), iph = await sha('i:' + ip + (req.headers.get('user-agent') || ''));
  if (!(await hit(env, 'f:' + (await sha(ip)), 8, 36e5))) return J({ msg: 'Terlalu banyak percobaan. Coba lagi nanti.' }, 429);
  const db = (await getDB(env)) || {}, f = (db.freebies || []).find(x => x.id === String(b.id) && x.on !== false);
  if (!f || f.kind === 'link') return J({ msg: 'Produk gratis ini tidak tersedia.' }, 404);
  if (f.until && now > endOf(f.until)) return J({ msg: 'Promo gratis ini sudah berakhir.' }, 409);
  const t = String(b.t || '').trim().slice(0, 600);
  if (f.kind === 'joki' && !t) return J({ msg: 'Isi format teks push kontak dulu.' }, 400);
  const img = String(b.proof || '');
  if (f.reqProof && (!/^data:image\/(png|jpe?g|webp);base64,/.test(img) || img.length > 1.5e6)) return J({ msg: 'Unggah screenshot bukti syarat dulu.' }, 400);
  const bl = await q(env, 'SELECT until FROM blocked WHERE w=?', w).first();
  if (bl && bl.until > now) return J({ msg: 'Nomor ini diblokir sementara. Hubungi admin bila ada kekeliruan.' }, 403);
  const o = { id: 'PNZ-' + rnd(3).toUpperCase(), tok: rnd(24), n, w, t: t || '-', pk: ((f.raffle ? 'Undian: ' : '') + String(f.t)).slice(0, 80), est: +f.days > 0 ? (+f.days) + ' hari' : 'Gratis', base: 0, addon: 0, code: 0, total: 0, pay: 'Lunas', st: 0, dead: 0, iph, at: now, up: now, exp: now, fid: f.id };
  if (f.raffle && await q(env, "SELECT 1 x FROM orders WHERE fid=? AND pk LIKE 'MENANG:%'", f.id).first()) return J({ msg: 'Undian ini sudah selesai.' }, 409);
  // Satu pernyataan atomik: cek kuota, satu klaim per nomor, dan batas per jaringan sekaligus saat menyimpan.
  const r = await q(env, `INSERT INTO orders(id,tok,n,w,t,pk,est,base,addon,code,total,pay,st,dead,iph,at,up,exp,fid)
    SELECT ?1,?2,?3,?4,?5,?6,?7,0,0,0,0,'Lunas',0,0,?8,?9,?9,?9,?10
    WHERE (?11<=0 OR (SELECT COUNT(*) FROM orders WHERE fid=?10 AND dead=0 AND st>=0)<?11)
    AND NOT EXISTS(SELECT 1 FROM orders WHERE fid=?10 AND w=?4 AND dead=0 AND st>=0)
    AND (SELECT COUNT(*) FROM orders WHERE fid IS NOT NULL AND iph=?8 AND at>?12)<3`,
    o.id, o.tok, o.n, o.w, o.t, o.pk, o.est, iph, now, f.id, Math.floor(+f.quota || 0), now - 864e5).run();
  if (!r.meta || !r.meta.changes) {
    if (await q(env, 'SELECT 1 x FROM orders WHERE fid=? AND w=? AND dead=0 AND st>=0', f.id, w).first()) return J({ msg: 'Nomor ini sudah pernah klaim produk ini. Cek statusnya lewat Cek Pesanan.' }, 409);
    if (+f.quota > 0 && (await q(env, 'SELECT COUNT(*) c FROM orders WHERE fid=? AND dead=0 AND st>=0', f.id).first()).c >= +f.quota) return J({ msg: 'Yah, kuota produk gratis ini sudah habis.' }, 409);
    return J({ msg: 'Terlalu banyak klaim dari jaringan ini hari ini. Coba lagi besok.' }, 429);
  }
  if (f.reqProof) await q(env, "UPDATE orders SET proof='syarat',proof_img=? WHERE id=?", img, o.id).run();
  return J({ ok: 1, order: pub(o) });
}

// KiPay: QRIS dinamis. Tanpa secret KIPAY_API_KEY, web memakai QRIS manual.
async function kipay(env, path, body) {
  const key = encodeURIComponent(String(env.KIPAY_API_KEY).trim());
  const r = await fetch(`https://api.kipay.biz.id/api/pay/${key}/transactions${path}`, { method: body ? 'POST' : 'GET', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, kode: r.status, isi: j, data: j.data || j.transaction || j };
}
async function casakuCreate(env, o) {
  if (!env.KIPAY_API_KEY || o.total <= 0) return;
  try {
    const { ok, kode, data: d } = await kipay(env, '', { amount: o.total, note: o.id });
    const qr = d.qr_payload || d.qr_string;
    if (!ok || !qr || !d.trx_id || !(+d.amount >= o.total)) return console.error('kipay', kode);
    o.code = +d.amount - o.total; o.total = +d.amount;
    await q(env, 'UPDATE orders SET code=?,total=? WHERE id=?', o.code, o.total, o.id).run();
    await q(env, 'INSERT INTO csk(oid,tx,qr) VALUES(?,?,?)', o.id, String(d.trx_id), qr).run();
    return qr;
  } catch (e) { console.error('kipay', e.message) }
}
// Status selalu ditanyakan langsung ke KiPay, isi webhook tidak dipercaya begitu saja
async function cekLunas(env, o) {
  try {
    const { ok, data: d } = await kipay(env, '/' + encodeURIComponent(o.tx));
    if (ok && d.status === 'paid' && +d.amount === o.total) await markPaid(env, o.id);
  } catch (e) { console.error('kipay', e.message) }
}
const markPaid = (env, id) => q(env, "UPDATE orders SET pay='Lunas',st=1,dead=0,rej=NULL,up=? WHERE id=? AND pay<>'Lunas'", NOW(), id).run();
async function casakuWebhook(req, env) {
  const b = await req.json().catch(() => ({})), tx = String(b.trx_id || b.data?.trx_id || b.transaction?.trx_id || '');
  if (tx && env.KIPAY_API_KEY) {
    const o = await q(env, "SELECT o.id,o.total,c.tx FROM csk c JOIN orders o ON o.id=c.oid WHERE c.tx=? AND o.pay<>'Lunas'", tx).first();
    if (o) await cekLunas(env, o);
  }
  return J({ status: 'success' });
}

// Diagnosa: buka /api/admin/kipay-test saat sudah login admin
async function casakuTest(env) {
  if (!String(env.KIPAY_API_KEY || '').trim()) return J({ hasil: 'Secret KIPAY_API_KEY belum terbaca' });
  try {
    const r = await kipay(env, '', { amount: 1000, note: 'TES' }), d = r.data;
    return J({ hasil: r.ok && (d.qr_payload || d.qr_string) ? 'BERHASIL' : 'GAGAL membuat QRIS', kode: r.kode, mode: d.mode, pesan: r.isi.message || r.isi.error, isiData: Object.keys(d) });
  } catch (e) { return J({ hasil: 'Tidak bisa menghubungi KiPay', pesan: e.name }) }
}

// Undian: pilih satu pemenang secara acak dari semua peserta di database
async function draw(req, env) {
  const fid = String((await req.json().catch(() => ({}))).fid || '');
  if (await q(env, "SELECT 1 x FROM orders WHERE fid=? AND pk LIKE 'MENANG:%'", fid).first()) return J({ msg: 'Undian ini sudah pernah diacak.' }, 409);
  const where = "fid=? AND dead=0 AND st>=0 AND pk LIKE 'Undian:%'";
  const count = (await q(env, 'SELECT COUNT(*) c FROM orders WHERE ' + where, fid).first()).c;
  if (!count) return J({ msg: 'Belum ada peserta.' }, 400);
  const x = crypto.getRandomValues(new Uint32Array(1))[0] % count;
  const win = await q(env, 'SELECT id,n,w,pk FROM orders WHERE ' + where + ' ORDER BY id LIMIT 1 OFFSET ?', fid, x).first();
  await q(env, "UPDATE orders SET pk=replace(pk,'Undian:','MENANG:'),up=? WHERE id=?", NOW(), win.id).run();
  await q(env, "UPDATE orders SET pk=replace(pk,'Undian:','Tidak menang:'),st=3,up=? WHERE fid=? AND pk LIKE 'Undian:%'", NOW(), fid).run();
  return J({ n: win.n, w: win.w, id: win.id, count });
}

// Komplain: hanya pemilik pesanan (token), pesanan lunas, sampai 7 hari setelah selesai
async function komplain(req, env, id) {
  const b = await req.json().catch(() => ({})), msg = String(b.msg || '').trim().slice(0, 500);
  const o = await q(env, 'SELECT id,pay,st,dead,up FROM orders WHERE id=? AND tok=?', id, String(b.tok || '-')).first();
  if (!o || o.pay !== 'Lunas' || o.dead) return J({ msg: 'Pesanan tidak bisa dikomplain.' }, 400);
  if (o.st >= 3 && NOW() - o.up > 7 * 864e5) return J({ msg: 'Masa garansi 7 hari sudah lewat.' }, 400);
  if (msg.length < 10) return J({ msg: 'Jelaskan masalahnya, minimal 10 huruf.' }, 400);
  if ((await q(env, 'SELECT COUNT(*) c FROM komplain WHERE oid=? AND done=0', id).first()).c >= 2) return J({ msg: 'Komplainmu masih diproses admin.' }, 429);
  await q(env, 'INSERT INTO komplain(id,oid,msg,at) VALUES(?,?,?,?)', crypto.randomUUID(), id, msg, NOW()).run();
  return J({ ok: 1 });
}

// Statistik: hanya jumlah per hari per halaman, tanpa data pengunjung
const wib = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
async function catatKunjungan(req, env) {
  const page = String((await req.json().catch(() => ({}))).page || '');
  if (/^(home|produk|joki|cek|informasi|kunjungan|(pesan|klaim|akun)-[\w-]{1,20})$/.test(page)) await q(env, 'INSERT INTO visits(day,page,n) VALUES(?,?,1) ON CONFLICT(day,page) DO UPDATE SET n=n+1', wib(NOW()), page).run();
  return J({ ok: 1 });
}

async function newOrder(req, env) {
  const b = await req.json().catch(() => ({})), n = String(b.n || '').trim().slice(0, 80), t = String(b.t || '').trim().slice(0, 600), w = String(b.w || '').replace(/\D/g, '');
  if (b.hp || !n || !t || !/^628\d{7,12}$/.test(w)) return J({ msg: 'Data pesanan tidak valid' }, 400);
  const cfg = await getDB(env), shut = closedMsg(cfg); if (shut) return J({ msg: shut }, 503);
  const rule = cfg?.settings || {};
  await sweep(env);
  const now = NOW(), iph = await sha('i:' + (req.headers.get('cf-connecting-ip') || '') + (req.headers.get('user-agent') || ''));
  const bl = await q(env, 'SELECT until FROM blocked WHERE w=?', w).first();
  if (bl && bl.until > now) return J({ msg: 'Nomor ini diblokir sementara karena pesanan sebelumnya tidak dibayar. Coba lagi nanti atau hubungi admin.' }, 403);
  if (await q(env, "SELECT 1 x FROM orders WHERE pay='Belum dibayar' AND dead=0 AND (w=? OR iph=?)", w, iph).first()) return J({ msg: 'Masih ada pesanan yang belum dibayar. Selesaikan atau tunggu kedaluwarsa dulu.' }, 409);
  if ((await q(env, 'SELECT COUNT(*) c FROM orders WHERE at>? AND (w=? OR iph=?)', now - 36e5, w, iph).first()).c >= (+rule.maxPerHour || 3)) return J({ msg: 'Terlalu banyak pesanan. Coba lagi nanti.' }, 429);
  const db = (await getDB(env)) || {}, c = calcSub(db, b);
  if (!c) return J({ msg: 'Paket tidak tersedia. Muat ulang halaman lalu pilih paket lagi.' }, 400);
  const { pk, base, addon } = c, pc = String(b.promo || '').trim().toUpperCase().slice(0, 24);
  let disc = 0;
  if (pc) { const r = await promoCalc(env, db, pc, c.sub, w); if (r.msg) return J({ msg: r.msg }, 400); disc = r.disc }
  const code = 0, o = { id: 'PNZ-' + rnd(3).toUpperCase(), tok: rnd(24), n, w, t, pk: pk.t, est: pk.days ? pk.days + ' hari' : String(b.est || '').slice(0, 40), base, addon, code, total: c.sub - disc, pay: 'Belum dibayar', st: 0, dead: 0, iph, at: now, up: now, exp: now + (+rule.expiry || 15) * 6e4, promo: disc ? pc : null, disc };
  await q(env, 'INSERT INTO orders(id,tok,n,w,t,pk,est,base,addon,code,total,pay,st,dead,iph,at,up,exp,promo,disc) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', o.id, o.tok, o.n, o.w, o.t, o.pk, o.est, o.base, o.addon, o.code, o.total, o.pay, o.st, 0, o.iph, o.at, o.up, o.exp, o.promo, o.disc).run();
  const qr = await casakuCreate(env, o);
  return J({ ok: 1, order: { ...pub(o), qr } });
}

async function strip(o, acc) {
  if (typeof o === 'string') { if (o.length > 800 && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(o)) { const id = (await sha(o)).slice(0, 32); acc.set(id, o); return '/api/media/' + id } return o }
  if (Array.isArray(o)) { const r = []; for (const x of o) r.push(await strip(x, acc)); return r }
  if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = await strip(o[k], acc); return r }
  return o;
}

async function mergeReports(env, d) {
  const rs = (await q(env, 'SELECT * FROM reports ORDER BY at').all()).results; if (!rs.length) return [];
  d.reports = d.reports || []; const have = new Set(d.reports.map(r => String(r.id)));
  for (const r of rs) if (!have.has(r.id)) d.reports.push({ id: r.id, w: r.w, reason: (r.cat ? '[' + r.cat + '] ' : '') + r.reason, at: r.at, done: false });
  return rs;
}
const dropReports = (env, rs) => rs.length ? env.DB.batch(rs.map(r => q(env, 'DELETE FROM reports WHERE id=?', r.id))) : 0;

async function track(u, env) {
  const id = String(u.searchParams.get('id') || '').toUpperCase().trim();
  const o = /^PNZ-[0-9A-F]{6}$/.test(id) ? await q(env, 'SELECT * FROM orders WHERE id=?', id).first() : null;
  if (!o) return J({ msg: 'Pesanan tidak ditemukan. Periksa nomor pesanan.' }, 404);
  await sweep(env); const r = pub((await q(env, 'SELECT * FROM orders WHERE id=?', id).first()) || o);
  // Hanya status: nomor pesanan saja tidak boleh membuka token, nama, nomor WhatsApp, atau teks pelanggan
  for (const k of ['tok', 'n', 'w', 't', 'rej', 'proof', 'promo']) delete r[k];
  return J({ ...r, view: 1 });
}

async function admin(req, env, u, p, me) {
  const m = req.method;
  if (p === '/api/admin/db' && m === 'GET') {
    const d = await getDB(env);
    if (d) { const rs = await mergeReports(env, d); if (rs.length) { await q(env, "UPDATE kv SET v=? WHERE k='db'", JSON.stringify(d)).run(); await dropReports(env, rs) } }
    return J({ db: d, email: me.email, name: me.name, role: me.role });
  }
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
    const rs = await mergeReports(env, d), s = JSON.stringify(d); if (s.length > 1.9e6) return J({ msg: 'Data terlalu besar (maks ~2 MB tanpa foto). Hapus data lama.' }, 413);
    for (const [, data] of acc) if (data.length > 1.9e6) return J({ msg: 'Ada foto yang terlalu besar (maks ~1,4 MB). Unggah ulang fotonya.' }, 413);
    for (const [id, data] of acc) await q(env, 'INSERT OR IGNORE INTO media(id,data) VALUES(?,?)', id, data).run();
    await q(env, "INSERT INTO kv(k,v) VALUES('db',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", s).run(); await dropReports(env, rs);
    return J({ ok: 1 });
  }
  if (p === '/api/admin/kipay-test' && m === 'GET') return casakuTest(env);
  if (p === '/api/admin/komplain' && m === 'GET') return J((await q(env, 'SELECT k.id,k.oid,k.msg,k.at,k.done,o.n,o.w,o.pk FROM komplain k JOIN orders o ON o.id=k.oid ORDER BY k.done,k.at DESC LIMIT 100').all()).results);
  if (p === '/api/admin/komplain' && m === 'POST') { const b = await req.json().catch(() => ({})); await q(env, 'UPDATE komplain SET done=1 WHERE id=?', String(b.id || '')).run(); return J({ ok: 1 }) }
  if (p === '/api/admin/stats') return J((await q(env, 'SELECT day,page,n FROM visits WHERE day>=? ORDER BY day', wib(NOW() - 29 * 864e5)).all()).results);
  if (p === '/api/admin/draw' && m === 'POST') return draw(req, env);
  if (p === '/api/admin/usage' && m === 'GET') {
    const free = {}, promo = {};
    for (const r of (await q(env, 'SELECT fid,COUNT(*) c FROM orders WHERE fid IS NOT NULL AND dead=0 AND st>=0 GROUP BY fid').all()).results) free[r.fid] = r.c;
    for (const r of (await q(env, 'SELECT promo,COUNT(*) c,COALESCE(SUM(disc),0) d FROM orders WHERE promo IS NOT NULL AND dead=0 AND st>=0 GROUP BY promo').all()).results) promo[r.promo] = { c: r.c, d: r.d };
    return J({ free, promo });
  }
  if (p === '/api/admin/orders' && m === 'DELETE') { if (me.role !== 'Super Admin') return J({ msg: 'Hanya Super Admin' }, 403); await q(env, 'DELETE FROM orders').run(); return J({ ok: 1 }) }
  if (p === '/api/admin/orders' && m === 'GET') { await sweep(env); return J((await q(env, 'SELECT * FROM orders ORDER BY at DESC LIMIT 300').all()).results.map(o => pub(o, 1))) }
  let x = p.match(/^\/api\/admin\/orders\/([\w-]+)$/);
  if (x && m === 'DELETE') { await q(env, 'DELETE FROM orders WHERE id=?', x[1]).run(); return J({ ok: 1 }) }
  if (x && m === 'POST') {
    const b = await req.json().catch(() => ({})), st = Math.trunc(+b.st);
    if (!['Belum dibayar', 'Menunggu verifikasi', 'Lunas', 'Kedaluwarsa', 'Ditolak'].includes(b.pay) || !(st >= -1 && st <= 3)) return J({ msg: 'Data tidak valid' }, 400);
    const now = NOW(), rej = b.rej ? String(b.rej).slice(0, 200) : null;
    if (b.pay === 'Belum dibayar' && st >= 0) await q(env, 'UPDATE orders SET pay=?,st=?,rej=?,up=?,dead=0,exp=? WHERE id=?', b.pay, st, rej, now, now + 9e5, x[1]).run(); // ditolak: beri waktu 15 menit untuk unggah bukti baru
    else if (b.pay === 'Lunas' || b.pay === 'Menunggu verifikasi') await q(env, 'UPDATE orders SET pay=?,st=?,rej=?,up=?,dead=0 WHERE id=?', b.pay, st, rej, now, x[1]).run();
    else await q(env, 'UPDATE orders SET pay=?,st=?,rej=?,up=? WHERE id=?', b.pay, st, rej, now, x[1]).run();
    return J({ ok: 1 });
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
  const p = u.pathname, m = req.method; let x;
  if (p === '/api/kipay/webhook' && m === 'POST') return casakuWebhook(req, env);
  if (m !== 'GET' && m !== 'HEAD') { const o = req.headers.get('origin'); if ((o && o !== u.origin) || req.headers.get('x-pnz') !== '1') return J({ msg: 'Permintaan ditolak' }, 403) }
  if (p === '/api/login' && m === 'POST') return login(req, env);
  if (p === '/api/logout' && m === 'POST') return J({ ok: 1 }, 200, { 'set-cookie': cookie('', 0) });
  if (p === '/api/site' && m === 'GET') {
    const d = await getDB(env); if (!d) return J(null, 200, { 'cache-control': 'public, max-age=15' });
    const db0 = { blocked: d.blocked };
    for (const k of ['users', 'auth', 'log', 'orders', 'reports', 'blocked', 'promos', 'templates', 'notes']) delete d[k];
    const cm = {}; for (const r of (await q(env, 'SELECT fid,COUNT(*) c FROM orders WHERE fid IS NOT NULL AND dead=0 AND st>=0 GROUP BY fid').all()).results) cm[r.fid] = r.c;
    d.freebies = (d.freebies || []).filter(f => f.on !== false).map(f => ({ ...f, claimed: cm[f.id] || 0 }));
    d.blocked = (db0.blocked || []).map(b => ({ w: b.w })); d.contacts = (d.contacts || []).filter(c => c.ap === 'Aktif' && !c.bl); d.accounts = (d.accounts || []).filter(a => a.s !== 'Draft');
    return J(d, 200, { 'cache-control': 'public, max-age=15' });
  }
  x = p.match(/^\/api\/media\/([0-9a-f]{32})$/);
  if (x && m === 'GET') {
    const r = await q(env, 'SELECT data FROM media WHERE id=?', x[1]).first(); if (!r) return new Response('Not found', { status: 404 });
    const [h, b] = r.data.split(','), bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i);
    return new Response(a, { headers: { 'content-type': h.slice(5).split(';')[0], 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" } });
  }
  if (p === '/api/orders' && m === 'POST') return newOrder(req, env);
  if (p === '/api/hit' && m === 'POST') return catatKunjungan(req, env);
  const km = p.match(/^\/api\/orders\/([\w-]+)\/komplain$/); if (km && m === 'POST') return komplain(req, env, km[1]);
  if (p === '/api/free' && m === 'POST') return claimFree(req, env);
  if (p === '/api/promo' && m === 'GET') { if (!(await hit(env, 'p:' + (await sha(req.headers.get('cf-connecting-ip') || '')), 30, 9e5))) return J({ msg: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' }, 429); return promoCheck(u, env) }
  if (p === '/api/track' && m === 'GET') { if (!(await hit(env, 't:' + (await sha(req.headers.get('cf-connecting-ip') || '')), 20, 9e5))) return J({ msg: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.' }, 429); return track(u, env) }
  x = p.match(/^\/api\/orders\/(PNZ-[0-9A-F]{6})(\/proof)?$/);
  if (x && !x[2] && m === 'GET') {
    const tok = u.searchParams.get('tok') || '-', find = () => q(env, 'SELECT o.*,c.tx,c.qr FROM orders o LEFT JOIN csk c ON c.oid=o.id WHERE o.id=? AND o.tok=?', x[1], tok).first();
    let o = await find();
    // Cadangan bila webhook tidak sampai: tanya KiPay sebelum pesanan dikedaluwarsakan
    if (o?.tx && o.pay === 'Belum dibayar' && env.KIPAY_API_KEY) await cekLunas(env, o);
    await sweep(env); o = await find();
    return o ? J({ ...pub(o), qr: o.qr || undefined }) : J({ msg: 'Pesanan tidak ditemukan' }, 404);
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
