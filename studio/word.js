/* Reads the dates out of a Word file (.docx), here on the phone or laptop. Nothing is sent anywhere.
   It understands a table with a date cell and the activities next to it, and lines like "14 January: Debate". */
(() => {
'use strict';
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], DAY = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WD = '(?:(sun|mon|tue|wed|thu|fri|sat)[a-z]*\\.?,?\\s+)?', DATE = new RegExp('^' + WD + '(\\d{1,2})(?:st|nd|rd|th)?\\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,?(?:\\s+(20\\d\\d))?(.*)$', 'i'), NUM = new RegExp('^' + WD + '(\\d{1,2})[/.](\\d{1,2})[/.](20\\d\\d)(.*)$', 'i');
async function unzip(file, want) {
  const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw 0;
  for (let i = 0, p = v.getUint32(e + 16, true); i < v.getUint16(e + 10, true); i++) {
    const n = v.getUint16(p + 28, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + n));
    if (name === want) { const at = v.getUint32(p + 42, true), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), data = b.subarray(from, from + v.getUint32(p + 20, true)); return v.getUint16(p + 10, true) ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(data); }
    p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  } throw 0;
}
const kids = (el, t) => [...el.childNodes].filter((x) => x.localName === t);
const lines = (el) => [...el.getElementsByTagName('*')].filter((x) => x.localName === 'p').flatMap((p) => { let s = ''; for (const x of p.getElementsByTagName('*')) { if (x.localName === 't') s += x.textContent; else if (x.localName === 'br') s += '\n'; else if (x.localName === 'tab') s += ' '; } return s.split('\n'); }).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const clean = (s) => String(s || '').replace(/^[A-Z]{1,3}\d{1,3}\s+/, '').slice(0, 140);
window.readWordDates = async (file) => {
  let doc; try { doc = new DOMParser().parseFromString(await unzip(file, 'word/document.xml'), 'application/xml'); if (doc.getElementsByTagName('parsererror').length) throw 0; } catch (e) { throw new Error('The dates in this file could not be read. You can still keep the file here.'); }
  const all = lines(doc.documentElement), years = {}; [file.name, ...all].join(' ').replace(/\b20[2-9]\d\b/g, (y) => { years[y] = (years[y] || 0) + 1; });
  const named = /\b(20[2-9]\d)\b/.exec(file.name) || /\b(20[2-9]\d)\b/.exec(all[0] || ''), year = named ? named[1] : Object.keys(years).sort((a, b) => years[b] - years[a])[0] || String(new Date().getFullYear());
  const read = (s) => { let m = DATE.exec(s), d, mo, y, rest, w; if (m) { w = m[1]; d = +m[2]; mo = MON.indexOf(m[3].toLowerCase()); y = +(m[4] || year); rest = m[5]; } else if ((m = NUM.exec(s))) { w = m[1]; d = +m[2]; mo = +m[3] - 1; y = +m[4]; rest = m[5]; } else return null; const t = new Date(Date.UTC(y, mo, d)); if (t.getUTCMonth() !== mo || t.getUTCDate() !== d) return null; return { date: t.toISOString().slice(0, 10), rest: rest.trim(), wrong: !!w && DAY[t.getUTCDay()] !== w.toLowerCase() }; };
  const out = [], add = (d, title) => { title = clean(title); if (title) out.push({ date: d.date, title, use: true, wrong: d.wrong }); };
  const el = [...doc.getElementsByTagName('*')];
  for (const tr of el.filter((x) => x.localName === 'tr')) {
    const cells = kids(tr, 'tc').map(lines), at = cells.findIndex((c) => c.some((s) => { const d = read(s); return d && !d.rest; })); if (at < 0) continue;
    const dates = cells[at].map(read).filter((d) => d && !d.rest), next = cells.slice(at + 1); dates.forEach((d, i) => add(d, dates.length > 1 ? (next[i] || [])[0] : (next.find((c) => c.length) || [])[0]));
  }
  for (const p of el.filter((x) => x.localName === 'p')) { let up = p.parentNode, inT = false; while (up) { if (up.localName === 'tc') { inT = true; break; } up = up.parentNode; } if (inT) continue; for (const s of lines({ getElementsByTagName: () => [p] , })) { const d = read(s), m = d && /^[:–—-]\s*(.+)$/.exec(d.rest); if (m && !read(m[1])) add(d, m[1]); } }
  return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(0, 200);
};
})();
