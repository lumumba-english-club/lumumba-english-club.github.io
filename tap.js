/* Phone feeling: small tap sounds, a short vibration and buttons that press in.
   The sounds are made by the phone itself, so there is nothing to download. */
(() => {
'use strict';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let on = true, ctx = null, noise = null; try { on = localStorage.getItem('ec-sound') !== 'false'; } catch (e) { /* off */ }

function audio() {
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
  if (!ctx) { ctx = new C(); noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .03), ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx;
}
function tick(freq, vol, len, wait = 0) { // the dry little click of a phone key
  const t = ctx.currentTime + wait, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.6; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(ctx.destination); s.start(t); s.stop(t + len);
}
function tone(from, to, vol, len, wait = 0) {
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
}
const SOUNDS = {
  tap: [8, () => { tick(2600, .22, .022); tone(1250, 700, .035, .03); }],
  tab: [10, () => { tick(1900, .2, .022); tone(620, 880, .05, .06); }],
  key: [6, () => { tick(1700, .34, .026); tone(420, 230, .05, .03); }],
  del: [6, () => { tick(1100, .34, .028); tone(300, 170, .05, .035); }],
  pop: [12, () => { tone(380, 980, .11, .085); }],
  good: [[14, 50, 24], () => { tone(660, 660, .08, .14); tone(990, 990, .08, .26, .1); }],
  bad: [[34, 50, 34], () => { tone(230, 170, .1, .13); tone(200, 140, .1, .16, .13); }],
  win: [[20, 60, 20, 60, 50], () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .08, .3, i * .1)); }],
};
function play(name) {
  if (!on || !SOUNDS[name]) return; const [buzz, sound] = SOUNDS[name];
  try { if (navigator.vibrate) navigator.vibrate(buzz); } catch (e) { /* not allowed */ }
  try { if (audio()) sound(); } catch (e) { /* no sound on this phone */ }
}
window.FX = { play, get on() { return on; }, set(v) { on = v; try { localStorage.setItem('ec-sound', String(v)); } catch (e) { /* off */ } if (v) play('pop'); } };

const HIT = 'a[href], button, .chip, .pick, label.pick, input[type="checkbox"], input[type="radio"]', QUIET = '[data-do="say"], [data-do="slow"], [data-do="sound"], [data-do="quizPick"], .skip';
document.addEventListener('click', (e) => {
  const b = e.target.closest(HIT); if (!b || b.disabled || (b.matches('label') && e.target.tagName !== 'INPUT')) return;
  if (!b.matches(QUIET)) play(b.closest('.keys') ? (b.dataset.k === 'del' ? 'del' : 'key') : b.closest('.tabs') ? 'tab' : b.closest('.react') && b.dataset.k ? 'pop' : 'tap');
  if (!calm && e.detail && e.clientX && !b.closest('.keys') && b.animate) { const r = document.createElement('i'); r.className = 'touch'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.body.append(r); r.animate([{ transform: 'scale(.35)', opacity: .5 }, { transform: 'scale(1)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => r.remove(); }
}, true);

// Buttons press in at once and spring back, even on a very quick tap.
let held = null, since = 0;
const free = () => { const b = held; if (!b) return; held = null; setTimeout(() => b.classList.remove('press'), Math.max(0, 110 - (performance.now() - since))); };
document.addEventListener('pointerdown', (e) => { free(); const b = e.target.closest('a[href], button'); if (!b || b.disabled) return; held = b; since = performance.now(); b.classList.add('press'); }, { passive: true });
['pointerup', 'pointercancel', 'blur'].forEach((n) => addEventListener(n, free, { passive: true }));
document.addEventListener('touchstart', () => {}, { passive: true }); // lets iPhones show pressed buttons
})();
