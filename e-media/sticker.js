/* Makes a sticker from a photo. Everything happens on the phone; only the finished sticker is sent. Gives back a picture or null. */
'use strict';
const ST = 320, STAR = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 78 : 150, a = -Math.PI / 2 + i * Math.PI / 5; return (i ? 'L' : 'M') + (160 + r * Math.cos(a)).toFixed(1) + ' ' + (172 + r * Math.sin(a)).toFixed(1); }).join('') + 'Z';
const ST_SHAPES = [['circle', 'Circle', 'M160 16A144 144 0 1 1 159.900 16Z'], ['square', 'Square', 'M72 16H248A56 56 0 0 1 304 72V248A56 56 0 0 1 248 304H72A56 56 0 0 1 16 248V72A56 56 0 0 1 72 16Z'], ['heart', 'Heart', 'M160 294C58 224 16 168 16 108C16 62 50 30 91 30C121 30 146 47 160 74C174 47 199 30 229 30C270 30 304 62 304 108C304 168 262 224 160 294Z'], ['star', 'Star', STAR], ['cut', 'Cut out', 'M160 40C200 40 206 84 196 112C250 128 270 180 262 268H58C50 180 70 128 124 112C114 84 120 40 160 40Z']];
async function makeSticker(photo) {
  const { sheet, toast, $, $$ } = window.EMX;
  const im = await createImageBitmap(photo), s = { k: 'circle', x: 0, y: 0, z: 1, cut: [] }, base = ST / Math.min(im.width, im.height); let drew = false, out = null;
  const done = sheet(`<h3>Make a sticker</h3><canvas class="stcan" width="640" height="640" tabindex="0" role="img" aria-label="Your photo. Move it with a finger or the arrow keys."></canvas><p class="muted center small sthint" aria-live="polite"></p><label class="stzoom">Bigger<input type="range" min="1" max="4" step=".02" value="1"></label><div class="stsh" role="group" aria-label="Shape">${ST_SHAPES.map(([k, n, p]) => `<button type="button" data-k="${k}" aria-pressed="${k === 'circle'}"><svg viewBox="0 0 320 320" aria-hidden="true"><path d="${p}" ${k === 'cut' ? 'stroke-dasharray="34 26"' : ''}/></svg><b>${n}</b></button>`).join('')}</div><p class="muted small center">Use a photo of a person only if they said yes.</p><div class="row two"><button class="btn" data-v="">Cancel</button><button class="btn main" type="button" data-save>Save</button></div>`, 'mkst');
  const d = $$('dialog.mkst').pop(), can = $('canvas', d), x = can.getContext('2d'), hint = $('.sthint', d);
  const place = (g) => { const w = im.width * base * s.z, h = im.height * base * s.z, lx = (w - ST) / 2, ly = (h - ST) / 2; s.x = Math.max(-lx, Math.min(lx, s.x)); s.y = Math.max(-ly, Math.min(ly, s.y)); g.drawImage(im, ST / 2 - w / 2 + s.x, ST / 2 - h / 2 + s.y, w, h); };
  const shape = () => { if (s.k !== 'cut') return new Path2D(ST_SHAPES.find((q) => q[0] === s.k)[2]); const p = new Path2D(); s.cut.forEach(([a, b], n) => (n ? p.lineTo(a, b) : p.moveTo(a, b))); if (!drew) p.closePath(); return p; };
  const box = () => { const a = s.cut.map((p) => p[0]), b = s.cut.map((p) => p[1]); return [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)]; }, big = () => { if (s.cut.length < 8) return false; const [a, b, e, f] = box(); return e - a > 40 && f - b > 40; };
  const paint = () => {
    x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, ST, ST); place(x); const p = shape(), open = s.k === 'cut' && (drew || !s.cut.length);
    if (!open) { x.fillStyle = 'rgba(10,8,10,.66)'; const o = new Path2D('M0 0H320V320H0Z'); o.addPath(p); x.fill(o, 'evenodd'); }
    x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = open ? 5 : 10; if (s.k !== 'cut' || s.cut.length) x.stroke(p);
    hint.textContent = s.k !== 'cut' ? 'Move the photo with your finger.' : s.cut.length && !drew ? 'Good. Draw again if you want to change it.' : 'Draw a line around the part you want.';
  };
  const spot = (e) => { const r = can.getBoundingClientRect(); return [Math.max(0, Math.min(ST, (e.clientX - r.left) / r.width * ST)), Math.max(0, Math.min(ST, (e.clientY - r.top) / r.height * ST))]; };
  const on = new Map(); let gap = 0, moved = false; const range = $('input', d), far = () => { const [a, b] = [...on.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  can.addEventListener('pointerdown', (e) => { e.preventDefault(); can.focus({ preventScroll: true }); moved = true; try { can.setPointerCapture(e.pointerId); } catch (q) { /* not needed */ } on.set(e.pointerId, spot(e)); if (on.size === 2) { gap = far(); if (drew) { drew = false; s.cut = []; } } else if (s.k === 'cut' && on.size === 1) { drew = true; s.cut = [spot(e)]; } paint(); });
  can.addEventListener('pointermove', (e) => { const was = on.get(e.pointerId); if (!was) return; const n = spot(e); on.set(e.pointerId, n); if (on.size === 2) { const g = far(); if (gap > 10) { s.z = Math.max(1, Math.min(4, s.z * g / gap)); range.value = s.z; } gap = g; } else if (s.k === 'cut') { if (drew) s.cut.push(n); } else { s.x += n[0] - was[0]; s.y += n[1] - was[1]; } paint(); });
  const up = (e) => { if (!on.delete(e.pointerId)) return; if (drew) { drew = false; if (!big()) { s.cut = []; } } paint(); setTimeout(() => { moved = false; }, 60); }; can.addEventListener('pointerup', up); can.addEventListener('pointercancel', up);
  can.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!m || s.k === 'cut') return; e.preventDefault(); s.x += m[0]; s.y += m[1]; paint(); });
  range.addEventListener('input', () => { s.z = +range.value; if (s.k === 'cut') s.cut = []; paint(); });
  d.addEventListener('click', (e) => { if (e.target === d && moved) e.stopImmediatePropagation(); }, true); // a finger that slides off the photo must not close the panel
  $('.stsh', d).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; s.k = b.dataset.k; s.cut = []; $$('.stsh button', d).forEach((q) => q.setAttribute('aria-pressed', q === b)); paint(); });
  const save = $('[data-save]', d); save.addEventListener('click', () => {
    if (s.k === 'cut' && !big()) { toast('Draw a line around the part you want first.'); return; }
    const o = document.createElement('canvas'), g = o.getContext('2d'), p = shape(); o.width = o.height = ST; let k = 1;
    if (s.k === 'cut') { const [a, b, e, f] = box(); k = 288 / Math.max(e - a, f - b); g.translate(ST / 2 - (a + e) / 2 * k, ST / 2 - (b + f) / 2 * k); g.scale(k, k); }
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 22 / k; g.stroke(p); g.save(); g.clip(p); g.fillStyle = '#fff'; g.fillRect(0, 0, ST, ST); place(g); g.restore();
    save.disabled = true; o.toBlob((b) => { out = b; d.close(); }, 'image/webp', .86); // phones that cannot make webp give a png by themselves
  });
  paint(); await done; im.close(); return out;
}
