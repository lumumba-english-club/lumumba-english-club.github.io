/* Watch together: a friends room (the one who opened it controls the clip) and the club room (a leader sets the time, it starts by itself). The rules live in supabase/setup.sql. The video is always YouTube's own player. */
(() => {
'use strice';
const { em, esc, ic, av, sheet, menu, sure, wait, toast, fail, hydrate, report, $, $$, pages, acts, Stop, forms } = EMX;
const YT = 'https://www.youtube-nocookie.com', pic = (yt) => `<img src="https://i.ytimg.com/vi/${esc(yt)}/hqdefault.jpg" alt="">`;
const F = (o) => new Intl.DateTimeFormat('en-GB', o), day = (d) => { const x = new Date(d), t = new Date(), n = Math.round((new Date(x).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : F({ weekday: 'long', day: 'numeric', month: 'long' }).format(x); };
const when = (d) => `${day(d)} at ${F({ hour: '2-digit', minute: '2-digit' }).format(new Date(d))}`, here = (n) => (n === 1 ? '1 person watching' : n + ' people watching');
const left = (s) => { const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, z = (x) => String(x).padStart(2, '0'); return d ? `${d} ${d === 1 ? 'day' : 'days'} ${h} h` : (h ? h + ':' + z(m) : m) + ':' + z(Math.floor(s) % 60); };

// ---------- on Home and on the Watch page ----------
EMX.showRing = (d) => { const w = d && d.show; return w ? `<a id="showring" href="#show/${w.id}" aria-label="${w.kind === 'club' ? 'Movie Night: ' : esc(w.by.name) + ' invites you to watch: '}${esc(w.title)}"><span class="gring shpic">${pic(w.yt)}<em>${w.live ? 'LIVE' : 'SOON'}</em></span><small>${w.kind === 'club' ? 'Movie Night' : esc(w.by.name)}</small></a>` : ''; };
const row = (w) => `<a class="rrow shrow" href="#show/${w.id}"><span class="shth">${pic(w.yt)}</span><span class="bw"><b>${esc(w.title || 'YouTube video')}</b><small>${w.kind === 'club' ? (w.live ? here(w.n) : when(w.starts)) : w.mine ? 'Your room' : `${esc(w.by.name)}'s room`}</small></span>${w.live ? '<i class="lv">LIVE</i>' : ''}</a>`;
EMX.watchTop = async () => {
  let d; try { d = await em('shows'); } catch (e) { return ''; } const [a, ...more] = d.club, staff = /admin|owner/.test(EMX.me.role), mine = d.friends.find((w) => w.mine);
  return `<div class="shows"><div class="sec"><h2>Movie Night</h2>${staff ? '<button class="link" data-do="showSet">Set a movie</button>' : ''}</div>${a ? `<a class="shbig" href="#show/${a.id}">${pic(a.yt)}<span><b>${esc(a.title)}</b><small>${a.live ? here(a.n) : when(a.starts)}</small></span>${a.live ? '<i class="lv">LIVE</i>' : ''}</a>${more.length ? `<div class="rooms">${more.map(row).join('')}</div>` : ''}` : `<p class="muted">No movie is set yet. ${staff ? 'Choose one for the whole club.' : 'The leaders choose it, and you get it in News for you.'}</p>`}
<div class="sec"><h2>Watch with friends</h2></div>${d.friends.length ? `<div class="rooms">${d.friends.map(row).join('')}</div>` : '<p class="muted">Pick a YouTube clip and invite your friends. It plays at the same time for all of you.</p>'}${mine ? '' : '<button class="btn main wide" data-do="showNew">Open a room</button>'}</div>`;
};

// ---------- YouTube's player: we talk to it with messages, so no code from YouTube runs in E-Media ----------
let r = null, box = null, P = null, last = 0, busy = false, said = 0, sent = 0;
const now = () => performance.now() / 1000, want = () => (r.playing ? r.pos + now() - r.got : r.pos), tell = (func, args = []) => { if (box && box.contentWindow) box.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args, id: 'show', channel: 'widget' }), YT); };
const at = () => (P.st === 1 ? P.t + now() - P.on : P.t); // where my player is
function player() {
  const f = $('#shvid'); if (!f) return; box = P = null;
  if (r.over) { f.innerHTML = `${pic(r.yt)}<div class="shcov"><b>The end</b><span>Thank you for watching.</span></div>`; return; }
  if (r.left > 0) { f.innerHTML = `${pic(r.yt)}<div class="shcov"><span>Starts in</span><b id="shleft" role="timer"></b><span>${when(r.starts)}</span></div>`; return; }
  const from = Math.floor(want()), b = document.createElement('iframe'); b.title = r.title || 'YouTube video'; b.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; b.allowFullscreen = true; b.referrerPolicy = 'strict-origin-when-cross-origin';
  b.src = `${YT}/embed/${encodeURIComponent(r.yt)}?enablejsapi=1&origin=${encodeURIComponent(location.origin)}&playsinline=1&rel=0&autoplay=${r.playing || (r.mine && !r.pos) ? 1 : 0}${from > 1 ? '&start=' + from : ''}`;
  P = { st: -1, t: from, on: now(), seek: 0, ok: false, born: now() }; f.replaceChildren(b); box = b;
}
addEventListener('message', (e) => {
  if (e.origin !== YT || !box || e.source !== box.contentWindow || !P) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (!m || typeof m !== 'object') return;
  if (!P.ok) { P.ok = true; tell('addEventListener', ['onStateChange']); tell('addEventListener', ['onError']); }
  if (m.event === 'onError') { P.bad = true; return hint(); }
  const i = m.event === 'onStateChange' ? { playerState: m.info } : m.info && typeof m.info === 'object' ? m.info : null; if (!i) return;
  if (typeof i.currentTime === 'number') { P.t = i.currentTime; P.on = now(); } if (typeof i.playerState === 'number' && i.playerState !== P.st) { if (P.st === 1) { P.t = at(); P.on = now(); } P.st = i.playerState; steer(); }
});
async function press(playing, pos) { // the opener's player leads: play, pause and jumps go to the friends
  if (now() - sent < .7) return; sent = now(); r.playing = playing; r.pos = Math.max(0, pos); r.got = now(); try { await em('show_set', { id: r.id, rev: r.rev, playing, pos: Math.round(r.pos * 10) / 10 }); } catch (e) { /* the next look tries again */ }
}
function steer() {
  if (!r || !P || !box) return; if (!P.ok) { if (now() - P.born < 20) box.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'show', channel: 'widget' }), YT); return hint(); }
  const t = at(), w = want();
  if (r.mine) { if (P.st === 1 && (!r.playing || Math.abs(t - w) > 2.5)) press(true, t); else if ((P.st === 2 || P.st === 0) && r.playing) press(false, t); else if (P.st === 2 && Math.abs(t - w) > 2.5) press(false, t); return hint(); }
  if (r.playing) { if (P.go && P.st !== 1 && P.st !== 3) { P.go = false; tell('seekTo', [w, true]); tell('playVideo'); P.seek = now(); } else if (P.st === 1 && Math.abs(t - w) > 3 && now() - P.seek > 8) { P.seek = now(); tell('seekTo', [w + .4, true]); } }
  else if (P.st === 1) { tell('pauseVideo'); tell('seekTo', [r.pos, true]); }
  hint();
}
function hint() {
  const h = $('#shhint'); if (!h || !r) return; let x = '', b = '';
  if (P && P.bad) x = r.mine ? 'YouTube does not let this clip play here. Choose another one.' : 'YouTube does not let this clip play here.';
  else if (r.over || r.left > 0) x = '';
  else if (!r.mine && !r.playing) x = `Paused by ${esc(r.by ? r.by.name : 'the leader')}`;
  else if (P && P.ok && P.st !== 1 && P.st !== 3 && now() - P.born > 4) { if (r.mine) x = r.playing ? '' : 'Press play. It starts for your friends too.'; else if (P.st === 2) { x = 'You paused.'; b = '<button class="btn small main" data-do="showCatch">Catch up</button>'; } else if (P.st !== 0) x = 'Press play on the video to join in.'; }
  const s = x ? `<span>${x}</span>${b}` : ''; if (h.dataset.was !== s) { h.dataset.was = s; h.innerHTML = s; h.hidden = !s; }
}

// ---------- the room ----------
let re = null; // the message I am answering
const quo = (o) => `<span class="qtx"><b>${esc(o.name)}</b><span>${esc(o.body)}</span></span>`;
const line = (m) => `<div class="shm" data-m="${m.id}"><a href="#u/${esc(m.by.username)}" tabindex="-1" aria-hidden="true">${av(m.by, 32)}</a><p data-do="showRe" data-id="${m.id}">${m.to ? `<span class="qt" data-do="showJump" data-id="${m.to.id}">${quo(m.to)}</span>` : ''}<b>${m.mine ? 'You' : esc(m.by.name)}</b> <span class="shw">${esc(m.body)}</span></p><button class="round" data-do="showMore" data-id="${m.id}" aria-label="More about this message">${ic.dots}</button></div>`;
const people = () => `<span class="gfaces">${r.faces.slice(0, 4).map((u) => av(u, 28)).join('')}</span><small>${r.over ? 'Finished' : r.left > 0 ? (r.n === 1 ? '1 person here' : r.n + ' people here') : here(r.n)}</small>`;
const bar = () => (r.mine ? `<button class="btn small" data-do="showClip">Change clip</button><button class="btn small main" data-do="showAsk">Invite</button>` : r.kind === 'club' && r.staff ? '<button class="link bad" data-do="showOff">Take it off</button>' : '');
const room = () => `<section class="shroom" id="show"><div class="phead"><button class="round glassy" data-do="showOut" aria-label="${r.mine ? 'Close the room' : 'Leave the room'}">${ic.x}</button><b>${r.kind === 'club' ? 'Movie Night' : r.mine ? 'Your room' : esc(r.by.name) + "'s room"}</b><button class="round glassy" data-do="showInfo" aria-label="More">${ic.dots}</button></div>
<div class="shvid" id="shvid"></div><div class="shhint" id="shhint" role="status" hidden></div><div class="shtit"><h2 id="shname">${esc(r.title || 'YouTube video')}</h2><div class="shbar"><span class="shppl" id="shppl">${people()}</span>${bar()}</div></div>
<div class="shsays" id="shsays" role="log" aria-label="Chat">${r.says.map(line).join('') || '<p class="muted center" id="shnone">Say hello in English.</p>'}</div>
<form class="shsay" id="fShow"><input name="t" maxlength="300" placeholder="Say something" aria-label="Your message, in English" autocomplete="off" enterkeyhint="send" required><button class="round go" aria-label="Send">${ic.send}</button></form></section>`;
function take(x) { x.got = now(); x.till = now() + x.left; r = x; if (x.says.length) said = Math.max(said, x.says.at(-1).id); }
const down = () => { const l = $('#shsays'); if (l) l.scrollTop = l.scrollHeight; };
// While I write, the movie stays: the room gets small as soon as the box is tapped, before the keyboard comes, so an iPhone has no reason to push the page up.
let full = 0, wide = 0, writing = false, came = false, start = false; const kept = () => { try { return +localStorage.getItem('em-keys') || 0; } catch (e) { return 0; } }, keep = (h) => { try { localStorage.setItem('em-keys', h); } catch (e) { /* not important */ } };
const box1 = () => $('#fShow input'), touch = matchMedia('(pointer: coarse)');
function fit() {
  const n = $('#show'), v = window.visualViewport, h = v ? v.height : innerHeight; if (!n) return; if (innerWidth !== wide) { wide = innerWidth; full = 0; } full = Math.max(full, innerHeight, document.documentElement.clientHeight, h);
  const mine = document.activeElement === box1() || start, keys = mine && (!v || v.scale < 1.1) && full - h > 120; // "keys": the phone says the keyboard is up
  if (keys) { came = true; if (kept() !== Math.round(h)) keep(Math.round(h)); } else if (came && mine) { came = false; writing = false; } // closed with the back button
  const small = mine && (keys || writing), was = n.classList.contains('typing'); n.classList.toggle('typing', small);
  n.style.height = small ? (keys ? h : Math.min(kept() || full, Math.round(full * .52))) + 'px' : ''; n.style.top = small && v ? Math.round(v.offsetTop) + 'px' : ''; if (small && scrollY) scrollTo(0, 0); if (small && (keys || !was)) down();
}
const settle = () => [0, 60, 160, 320, 520, 800, 1200].forEach((t) => setTimeout(fit, t)); // an iPhone tells it late, and sometimes not at all
function begin() { if (writing) return; writing = touch.matches; came = false; start = true; fit(); start = false; settle(); }
document.addEventListener('focusin', (e) => { if (e.target === box1()) begin(); });
document.addEventListener('focusout', (e) => { if (e.target.closest && e.target.closest('#fShow')) setTimeout(() => { if (document.activeElement !== box1()) { writing = came = false; fit(); } }, 90); });
if (window.visualViewport) { visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }
document.addEventListener('mousedown', (e) => { if (e.target.closest('#fShow .go, #fShow .qbar button')) e.preventDefault(); }); // the keyboard stays open

// ---------- answer one message: tap it, or pull it to the right ----------
function answer(m) { const f = $('#fShow'); if (!f) return; const o = $('.qbar', f); if (o) o.remove(); re = m; const n = f.elements.t; n.placeholder = m ? (m.name === 'You' ? 'Add to your message' : 'Answer ' + m.name) : 'Say something'; if (!m) return; f.insertAdjacentHTML('afterbegin', `<div class="qbar"><span class="qt">${quo(m)}</span><button type="button" class="round plain" data-do="showNoRe" aria-label="Do not answer this message">${ic.x}</button></div>`); if (document.activeElement !== n) { begin(); n.focus({ preventScroll: true }); } down(); }
const said1 = (i) => { const n = $(`#shsays [data-m="${+i}"]`); return n && { id: +i, name: $('p > b', n).textContent, body: $('.shw', n).textContent }; };
let pull = null; document.addEventListener('pointerdown', (e) => { const n = e.target.closest('.shm'); pull = n && !e.target.closest('button') ? { n, x: e.clientX, y: e.clientY, d: 0, on: false } : null; });
document.addEventListener('pointermove', (e) => { if (!pull) return; const x = e.clientX - pull.x, y = Math.abs(e.clientY - pull.y); if (!pull.on) { if (y > 12 && y > x) { pull = null; return; } if (x < 12 || x < y * 1.5) return; pull.on = true; pull.n.classList.add('pulled'); } pull.d = Math.max(0, Math.min(72, x)); pull.n.style.transform = `translateX(${pull.d}px)`; });
const let1 = (go) => { const q = pull; pull = null; if (!q || !q.on) return; q.n.classList.remove('pulled'); q.n.style.transform = ''; if (go && q.d > 48) answer(said1(q.n.dataset.m)); }; document.addEventListener('pointerup', () => let1(true)); document.addEventListener('pointercancel', () => let1(false));
function paint(x) { // only what changed: the video and the half-written message stay
  const old = r, l = $('#shsays'); if (!l || !old || old.id !== x.id) return; const was = { ...old }; if (x.mine && was.rev === x.rev && now() - sent < 4) { x.playing = was.playing; x.pos = was.pos + (was.playing ? now() - was.got : 0); } take(x);
  if (was.rev !== x.rev || was.over !== x.over || (was.left > 0) !== (x.left > 0)) { $('#shname').textContent = x.title || 'YouTube video'; player(); } else if (P && !x.mine && x.playing && !was.playing) P.go = true;
  const near = l.scrollHeight - l.scrollTop - l.clientHeight < 90, fresh = x.says.filter((m) => !$(`[data-m="${m.id}"]`, l)); x.cut.forEach((i) => { const n = $(`[data-m="${i}"]`, l); if (n) n.remove(); $$(`.qt[data-id="${i}"]`, l).forEach((q) => q.remove()); if (re && re.id === i) answer(null); });
  if (fresh.length) { const n = $('#shnone'); if (n) n.remove(); l.insertAdjacentHTML('beforeend', fresh.map(line).join('')); if (near || fresh.some((m) => m.mine)) down(); }
  const p = $('#shppl'), h = people(); if (p.dataset.was !== h) { p.dataset.was = h; p.innerHTML = h; } hydrate($('#show')); steer();
}
const on = () => r && EMX.route[0] === 'show' && $('#show');
async function look() { if (busy || document.hidden || !on()) return; busy = true; last = now(); const i = r.id; try { const x = await em('show', { id: i, after: said }); if (r && r.id === i && on()) paint(x); } catch (e) { if (e instanceof Stop && /closed/.test(e.message) && on() && r.id === i) { r = box = P = null; toast('The room is closed.'); location.hash = 'watch'; } } finally { busy = false; } }
setInterval(() => {
  if (!on()) { if (r && EMX.route[0] !== 'show') r = box = P = null; return; }
  const c = $('#shleft'); if (c) { const s = Math.max(0, r.till - now()); c.textContent = left(Math.ceil(s)); if (s <= 0 && now() - last > 1) look(); }
  steer(); if (now() - last > (r.kind === 'club' ? 4 : 2)) look();
}, 500);
document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
const soon = async () => { while (busy) await new Promise((ok) => setTimeout(ok, 60)); await look(); };

pages.show = async (i) => {
  said = 0; r = box = P = re = null; writing = came = false; let x; try { x = await em('show', { id: i }); } catch (e) { if (e instanceof Stop && /closed/.test(e.message)) return `<section class="wrap narrow play"><div class="phead"><a class="round glassy" href="#watch" aria-label="Back">${ic.back}</a><b>Watch together</b><span></span></div><div class="lob"><h2>This room is closed</h2><p>Open your own room and invite your friends.</p><a class="btn main" href="#watch">Go to Watch</a></div></section>`; throw e; }
  take(x); last = now(); acts.dockOff(); setTimeout(() => { if (on()) { player(); hint(); down(); fit(); } }, 0); return room();
};
const pals = async (skip = new Set()) => (await em('people', { friends: true })).filter((u) => !skip.has(u.id)), tick = (l) => `<div class="friends">${l.map((u) => `<label class="pick">${av(u, 44)}<span><b>${esc(u.name)}</b><small>@${esc(u.username)}</small></span><input type="checkbox" name="u:${esc(u.username)}" value="1"></label>`).join('')}</div>`, chosen = (v) => Object.keys(v).filter((k) => k.startsWith('u:')).map((k) => k.slice(2));
const linkIn = '<label>YouTube link<input name="l" inputmode="url" autocomplete="off" required></label><small class="muted">In YouTube press Share, then Copy link.</small>';
async function clip(l) { const yt = EMX.ytId(l); if (!yt) throw new Stop('That is not a YouTube link. Copy it from YouTube with Share.'); return { yt, title: await EMX.ytTitle(yt) || 'YouTube video' }; }
async function ask(id, to) { let n = 0; for (const u of to) { try { await em('show_ask', { id, username: u }); n++; } catch (e) { fail(e); } } if (n) toast(n === 1 ? '1 friend invited.' : n + ' friends invited.'); }
Object.assign(acts, {
  showNew: (b) => wait(b, async () => { const l = await pals(), v = await sheet(`<form class="form"><h3>Watch with friends</h3>${linkIn}${l.length ? `<p class="flab">Who is invited?</p>${tick(l)}` : '<p class="muted">You can invite members when you both follow each other. You have nobody to invite yet.</p>'}<button class="btn main wide">Open the room</button></form>`); if (!v) return; const id = await em('show_new', await clip(v.l)); await ask(id, chosen(v)); location.hash = 'show/' + id; }),
  showClip: (b) => wait(b, async () => { const v = await sheet(`<form class="form"><h3>Change the clip</h3>${linkIn}<button class="btn main wide">Change it</button></form>`); if (!v) return; await em('show_new', await clip(v.l)); await soon(); }),
  showAsk: (b) => wait(b, async () => { const l = await pals(new Set(r.faces.map((u) => u.id))), i = r.id; if (!l.length) { await sheet('<h3>No friends to invite</h3><p class="muted">You can invite members when you both follow each other.</p><button class="btn main wide" data-v="">All right</button>'); return; } const v = await sheet(`<form class="form"><h3>Invite friends</h3><p class="muted">They get it in News for you.</p>${tick(l)}<button class="btn main wide">Invite</button></form>`); if (!v) return; const to = chosen(v); if (!to.length) throw new Stop('Choose a friend first.'); await ask(i, to); }),
  showRe(b) { answer(said1(b.dataset.id)); },
  showNoRe() { answer(null); },
  showJump(b) { const n = $(`#shsays [data-m="${+b.dataset.id}"]`); if (!n) return toast('That message is further up.'); n.scrollIntoView({ block: 'center', behavior: EMX.calm ? 'auto' : 'smooth' }); n.classList.remove('lit'); void n.offsetWidth; n.classList.add('lit'); },
  showCatch() { if (!P) return; tell('seekTo', [want() + .4, true]); tell('playVideo'); P.seek = now(); },
  async showOut() { if (!r) { location.hash = 'watch'; return; } if (r.mine && !(await sure('Close the room?', 'It closes for your friends too.', 'Close it', 'Stay'))) return; try { await em('show_out', { id: r.id }); } catch (e) { return fail(e); } r = box = P = null; EMX.feed.deck = null; location.hash = 'watch'; },
  async showInfo() { if (!r) return; const w = r, v = await menu(w.kind === 'club' ? 'It plays at the same time for the whole club.' : w.mine ? 'You control the clip. Your friends see the same moment.' : `${esc(w.by.name)} controls the clip.`, [w.by && !w.by.me && w.by.id !== EMX.me.id && ['rep', 'Report this clip', 1], w.by && w.by.id !== EMX.me.id && ['see', `See ${esc(w.by.name)}'s profile`]]); try { if (v === 'rep') await report('clip', w.id); if (v === 'see') location.hash = 'u/' + w.by.username; } catch (e) { fail(e); } },
  async showMore(b) { const w = r, i = +b.dataset.id, mine = $('b', b.parentElement).textContent === 'You', v = await menu('', [['re', 'Reply'], (mine || (w.kind === 'club' && w.staff)) && ['del', 'Delete this message', 1], !mine && ['rep', 'Report this message', 1]]); try { if (v === 're') answer(said1(i)); if (v === 'del') { await em('show_unsay', { id: w.id, say: i }); const n = $(`[data-m="${i}"]`); if (n) n.remove(); $$(`.shm .qt[data-id="${i}"]`).forEach((q) => q.remove()); if (re && re.id === i) answer(null); } if (v === 'rep') await report('watch', i); } catch (e) { fail(e); } },
  showSet: (b) => wait(b, async () => {
    const z = (n) => String(n).padStart(2, '0'), d = new Date(), today = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
    const v = await sheet(`<form class="form"><h3>Set a club movie</h3>${linkIn}<label>Name of the movie<input name="n" maxlength="120" autocomplete="off"><small>Leave it empty to use the name from YouTube.</small></label><label>How many minutes is it?<input name="m" type="number" inputmode="numeric" min="1" max="300" required></label><div class="row two"><label>Day<input name="d" type="date" min="${today}" value="${today}" required></label><label>Time<input name="h" type="time" value="20:00" required></label></div><p class="muted small">Watch it yourself first. Every member gets it in News for you, and it starts by itself.</p><button class="btn main wide">Set the movie</button></form>`); if (!v) return;
    const c = await clip(v.l), t = new Date(`${v.d}T${v.h}`); if (isNaN(t)) throw new Stop('Choose the day and the time.'); await em('show_club', { yt: c.yt, title: v.n.trim() || c.title, mins: +v.m, starts: t.toISOString() }); toast('The movie is set.'); EMX.draw(true); }),
  async showOff() { if (!r || !(await sure('Take this movie off?', 'The room closes for everybody.', 'Take it off', 'Keep it'))) return; try { await em('show_off', { id: r.id }); r = box = P = null; toast('The movie is off.'); location.hash = 'watch'; } catch (e) { fail(e); } },
});
forms.fShow = async (f) => { const n = f.elements.t, t = n.value.trim(), q = re, i = r && r.id; if (!t || !i || !(await EMX.english(t))) return; f.reset(); answer(null); try { await em('show_say', { id: i, body: t, ...(q ? { reply: q.id } : {}) }); } catch (e) { if (f.isConnected && !n.value) { n.value = t; if (q) answer(q); } throw e; } await soon(); down(); };
})();
