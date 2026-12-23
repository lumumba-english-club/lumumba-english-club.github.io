/* Locked chats between two members. Everything is closed and opened here, on the phone. The storage only keeps closed boxes.
   - Each member has a pair of keys (ECDH P-256). The open half goes to friends. The secret half stays on this phone, and a copy
     closed with the member's password (PBKDF2, AES-GCM) is kept in the storage, so a new phone can open it.
   - Each message is closed with AES-GCM and carries a check number (SHA-256), so a report cannot be faked. */
window.EMLOCK = (box) => {
'use strict';
const { em, Stop, me, store } = box;
const X = window.crypto && crypto.subtle, able = !!(X && window.indexedDB), ROUNDS = 600000, te = new TextEncoder(), td = new TextDecoder('utf-8', { fatal: true });
const b64 = (b) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, un = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), some = (n) => crypto.getRandomValues(new Uint8Array(n));
const EC = { name: 'ECDH', namedCurve: 'P-256' }, sha = async (t) => new Uint8Array(await X.digest('SHA-256', te.encode(t))), hex = (u) => [...u].map((x) => x.toString(16).padStart(2, '0')).join('');

// ---------- the keys on this phone ----------
const disk = async (how, fn) => { const d = await new Promise((ok, no) => { const r = indexedDB.open('em-lock', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); try { return await new Promise((ok, no) => { const t = d.transaction('k', how), q = fn(t.objectStore('k')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const mem = new Map(), pairs = new Map(), done = new Map(), fkeys = new Map(); let srv; // srv: my lock as the storage knows it. undefined: not asked yet, null: none
async function mine(i) { if (!able || !i || !me()) return null; if (mem.has(i)) return mem.get(i); let r = null; try { r = await disk('readonly', (o) => o.get(i)); } catch (e) { /* off */ } if (!r || r.who !== me().id) return null; mem.set(i, r); return r; }
async function keepKey(i, r) { const x = { ...r, who: me().id }; if (i !== 'wait') mem.set(i, x); try { await disk('readwrite', (o) => o.put(x, i)); } catch (e) { /* only until the app is closed */ } }

// ---------- the password box around the secret key ----------
const boxKey = async (p, salt, n) => X.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: n }, await X.importKey('raw', te.encode(p), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function wrap(raw, pub, p) { const s = some(16), i = some(12); return { s: b64(s), i: b64(i), x: b64(await X.encrypt({ name: 'AES-GCM', iv: i, additionalData: te.encode('em1|key|' + pub) }, await boxKey(p, s, ROUNDS), raw)), n: ROUNDS }; }
async function unwrap(k, p) { for (const w of k.wraps) { if (!(w.n >= ROUNDS && w.n <= 5e6)) continue; try { return await X.decrypt({ name: 'AES-GCM', iv: un(w.i), additionalData: te.encode('em1|key|' + k.pub) }, await boxKey(p, un(w.s), w.n), un(w.x)); } catch (e) { /* another password */ } } return null; }
const secret = (raw) => X.importKey('pkcs8', raw, EC, false, ['deriveBits']);
async function make(p) { const k = await X.generateKey(EC, true, ['deriveBits']), pub = b64(await X.exportKey('raw', k.publicKey)), raw = await X.exportKey('pkcs8', k.privateKey); return { pub, wrap: await wrap(raw, pub, p), key: await secret(raw) }; }
async function ask() { srv = (await em('key')).mine; return srv; }
async function put(k, old) { const i = await em('key_new', { pub: k.pub, wrap: k.wrap, ...(old ? { replace: old } : {}) }); await keepKey(i, { key: k.key, pub: k.pub }); srv = { id: i, pub: k.pub, wraps: [k.wrap] }; }

async function enter(p, again) { // p is the right password of now. 'new': a first lock was made. 'open': my lock is open. 'old': it is closed with an older password
  if (!able) return 'off'; const k = await ask();
  if (!k) { try { await put(await make(p)); return 'new'; } catch (e) { if (again || !(e instanceof Stop) || !/another phone/.test(e.message)) throw e; return enter(p, true); } }
  if (await mine(k.id)) return 'open'; const raw = await unwrap(k, p); if (!raw) return 'old'; await keepKey(k.id, { key: await secret(raw), pub: k.pub }); return 'open';
}
async function old(was, p) { const k = await ask(), raw = k && await unwrap(k, was); if (!raw) return false; await em('key_wrap', { id: k.id, wrap: await wrap(raw, k.pub, p), only: true }); await keepKey(k.id, { key: await secret(raw), pub: k.pub }); return true; } // the old password still opens it: close it with the new one
async function renew(p) { const k = await ask(); await put(await make(p), k && k.id); }
async function change(was, p) { // before a new password: add a second box. Gives back what to do after it
  if (!able) return null; const k = await ask(), raw = k && await unwrap(k, was); if (!raw) return null; const w = await wrap(raw, k.pub, p); await em('key_wrap', { id: k.id, wrap: w }); return () => em('key_wrap', { id: k.id, wrap: w, only: true });
}
async function hold(p) { if (able) await keepKey('wait', await make(p)); } // a new member who still waits for the Chairperson: the lock is ready and goes up later
async function settle() { if (!able || srv !== undefined) return false; let w = null; if (!(await ask())) { try { w = await disk('readonly', (o) => o.get('wait')); } catch (e) { /* off */ } if (w && w.who === me().id) await put(w); else w = null; } try { await disk('readwrite', (o) => o.delete('wait')); } catch (e) { /* off */ } return !!w; }
async function forget() { mem.clear(); pairs.clear(); done.clear(); fkeys.clear(); srv = undefined; store.del('em-pins'); if (able) try { await disk('readwrite', (o) => o.clear()); } catch (e) { /* off */ } }

// ---------- one chat ----------
const pins = () => store.get('em-pins', {}), pin = (u, k) => { const p = pins(); p[u] = { id: k.id, pub: k.pub }; store.set('em-pins', p); };
async function look(c) { // how this chat stands: off, none (I have no lock), shut (my lock is not open here), alone (my friend has none yet), locked
  if (c.kind !== 'dm') return 'group'; const k = c.keys || {}, was = c.with && pins()[c.with.id]; c.fresh = false; if (srv !== undefined && k.mine && (!srv || srv.id !== k.mine)) srv = undefined; // a new lock was made on another phone
  if (!able) return k.mine ? 'off' : 'none'; if (!k.mine) return 'none'; if (!(await mine(k.mine))) return 'shut'; if (!k.theirs) return was ? 'lost' : 'alone';
  if (!was) pin(c.with.id, k.theirs); else if (was.id !== k.theirs.id || was.pub !== k.theirs.pub) c.fresh = true; return 'locked';
}
async function pair(room, i, o, pub) { // the same key comes out on both phones, and nowhere else
  const n = [room, i, o, pub].join('|'); if (pairs.has(n)) return pairs.get(n); const m = await mine(i); if (!m) return null;
  const bits = await X.deriveBits({ name: 'ECDH', public: await X.importKey('raw', un(pub), EC, false, []) }, m.key, 256), h = await X.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  const k = await X.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: te.encode(`em1|${room}|${Math.min(i, o)}|${Math.max(i, o)}`) }, h, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); pairs.set(n, k); return k;
}
const tie = (room, kind, from, to) => te.encode(`em1|${room}|${kind}|${from}|${to}`), clean = (t) => (t.toWellFormed ? t.toWellFormed() : t).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 1500), build = (t, n, f) => JSON.stringify({ t, n, ...(f ? { f: { k: f.k, i: f.i, m: f.m } } : {}) });
const B = /^[A-Za-z0-9+/]+=*$/, MIME = /^(image\/(jpeg|webp|png)|audio\/(webm|mp4|ogg))$/;
function read(o) { // only a plain message in exactly our own shape: then a report shows the same words that the friend saw
  const p = JSON.parse(o), f = p.f; if (typeof p.t !== 'string' || p.t !== clean(p.t) || !B.test(p.n) || (f && !(B.test(f.k) && B.test(f.i) && MIME.test(f.m))) || build(p.t, p.n, f) !== o) throw new Error('shape'); return p;
}
async function close(c, kind, t, f) { const k = c.keys, a = k.mine, b = k.theirs.id, o = build(clean(t || ''), b64(some(16)), f), iv = some(12), x = new Uint8Array(await X.encrypt({ name: 'AES-GCM', iv, additionalData: tie(c.id, kind, a, b) }, await pair(c.id, a, b, k.theirs.pub), te.encode(o))), all = new Uint8Array(12 + x.length); all.set(iv); all.set(x, 12); return { x: b64(all), c: hex(await sha(o)), me: a, ot: b }; }
async function raw(room, kind, l, from, to) { // the opened text of one closed message, or null when this phone does not have the key
  const k = await pair(room, l.me, l.ot, l.pub); if (!k) return null; const n = [room, kind, from, to, l.c, l.x].join('|'); if (done.has(n)) return done.get(n);
  const u = un(l.x), o = td.decode(await X.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: tie(room, kind, from, to) }, k, u.subarray(12))); if (hex(await sha(o)) !== l.c) throw new Error('check number'); read(o); if (done.size > 1500) done.clear(); done.set(n, o); return o;
}
async function open(room, m, cut) { // changes a message from the storage into one the app can draw
  if (!m || !m.lock) return m; const l = m.lock; delete m.lock; m.locked = true;
  try { const o = await raw(room, m.kind, l, m.mine ? l.me : l.ot, m.mine ? l.ot : l.me); if (o == null) { m.kind = 'shut'; m.media = null; m.body = srv && srv.id !== l.me ? 'Old locked message' : 'Locked message'; return m; } const p = read(o); m.body = cut ? p.t.slice(0, 140) : p.t; if (p.f && m.media) fkeys.set(m.media, p.f); }
  catch (e) { m.kind = 'shut'; m.media = null; m.body = 'This message could not be opened.'; } return m;
}
const chat = async (r) => { await Promise.all(r.list.flatMap((m) => [open(r.id, m), open(r.id, m.to, true)])); return r; }, rooms = async (r) => { await Promise.all(r.chats.map((c) => open(c.id, c.last, true))); return r; };

// ---------- photos and voice notes ----------
async function shut(blob) { const k = some(32), i = some(12), x = await X.encrypt({ name: 'AES-GCM', iv: i }, await X.importKey('raw', k, 'AES-GCM', false, ['encrypt']), await blob.arrayBuffer()); return { blob: new Blob([x], { type: 'application/octet-stream' }), f: { k: b64(k), i: b64(i), m: blob.type.split(';')[0] } }; }
async function file(f, buf) { const k = fkeys.get(f); if (!k || !MIME.test(k.m)) throw new Stop('This file is locked.'); try { return new Blob([await X.decrypt({ name: 'AES-GCM', iv: un(k.i) }, await X.importKey('raw', un(k.k), 'AES-GCM', false, ['decrypt']), buf)], { type: k.m }); } catch (e) { throw new Stop('This file could not be opened.'); } }

// ---------- a report: this phone opens the few messages that go with it ----------
async function forReport(kind, i) {
  const l = await em('report_pack', { kind, id: i }), out = {}; let need = false;
  for (const m of l) if (m.locks) out[m.id] = await Promise.all(m.locks.map(async (z) => { try { const me1 = m.mine ? z.ka : z.kb, ot = m.mine ? z.kb : z.ka, o = await raw(m.room, m.kind, { x: z.x, c: z.c, me: me1, ot, pub: m.pubs[ot] }, z.ka, z.kb); if (o == null && srv && srv.id === me1) need = true; return o; } catch (e) { return null; } }));
  if (need) throw new Stop('Open your locked chats with your password first. Then report again.'); return l.length ? { open: out, upto: l.at(-1).id } : {};
}
async function code(c) { const m = await mine(c.keys.mine), u = await sha('em1|' + [m.pub, c.keys.theirs.pub].sort().join('|')), v = new DataView(u.buffer); return [0, 4, 8, 12, 16, 20].map((i) => String(v.getUint32(i) % 100000).padStart(5, '0')).join(' '); }
const state = async () => { if (!able) return 'off'; if (srv === undefined) await ask(); return !srv ? 'none' : (await mine(srv.id)) ? 'open' : 'shut'; };
return { able, enter, old, renew, change, hold, settle, forget, look, close, shut, file, chat, rooms, forReport, code, state, trust: (c) => { pin(c.with.id, c.keys.theirs); c.fresh = false; }, keep: (f, k) => { if (f && k) fkeys.set(f, k); }, knows: (f) => fkeys.has(f) };
};
