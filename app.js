/* English Club website: fills each page from data.js and runs the buttons.
   Do not edit; change data.js instead. */
(function () {
  const S = window.SITE || {};
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parse = (d) => (d ? new Date(d + 'T00:00:00') : null);
  const long = (d) => parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const limit = (el, list) => (el && el.dataset.limit ? list.slice(0, +el.dataset.limit) : list);
  const empty = (title, text) => `<div class="empty"><img src="assets/logo.png" alt=""><div><b>${title}</b>${text}</div></div>`;
  const club = S.club || {};

  // ---------- theme switch (light by default, remembered) ----------
  const root = document.documentElement, themeBtn = $('.theme-btn');
  const setTheme = (t) => {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (themeBtn) { themeBtn.setAttribute('aria-pressed', t === 'dark'); themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); }
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t === 'dark' ? '#1d0b0f' : '#6d1220';
  };
  setTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  if (themeBtn) themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  // ---------- mobile menu ----------
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
    window.addEventListener('resize', () => { if (window.innerWidth > 980 && menu.classList.contains('open')) setMenu(false); });
  }

  // ---------- join buttons: the Google Form, or the How to join section ----------
  document.querySelectorAll('[data-join]').forEach((a) => {
    if (club.joinFormUrl) { a.href = club.joinFormUrl; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.href = 'about.html#join'; a.removeAttribute('target'); }
  });

  // ---------- simple text fields ----------
  document.querySelectorAll('[data-k]').forEach((el) => {
    const v = el.dataset.k.split('.').reduce((o, k) => o && o[k], S);
    if (v) el.textContent = v;
  });
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  // ---------- events ----------
  const events = S.events || [];
  const upcoming = events.filter((e) => !e.date || parse(e.date) >= today).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const past = events.filter((e) => e.date && parse(e.date) < today).sort((a, b) => b.date.localeCompare(a.date));
  const evList = $('#eventList');
  if (evList) {
    evList.innerHTML = upcoming.length ? limit(evList, upcoming).map((e) => {
      const d = parse(e.date);
      const box = d ? `<div class="date"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })} ${d.getFullYear()}</span></div>`
        : `<div class="date tba"><b>TBA</b><span>Date soon</span></div>`;
      const meta = [d ? long(e.date) : 'Date to be announced', e.time, e.venue].filter(Boolean).map(esc).join(' · ');
      return `<article class="ev">${box}<div><h3>${esc(e.title)}</h3><p class="meta">${meta}</p><p>${esc(e.text)}</p></div>
        ${e.poster ? `<button class="poster" type="button" data-lb="${esc(e.poster)}" data-cap="${esc(e.title)}" aria-label="Open the poster for ${esc(e.title)}"><img src="${esc(e.poster)}" alt="Poster: ${esc(e.title)}" loading="lazy"></button>` : ''}</article>`;
    }).join('') : empty('No events announced yet', 'New events go up here as soon as their dates are confirmed.');
  }
  const pastWrap = $('#pastWrap');
  if (pastWrap && past.length) {
    pastWrap.hidden = false;
    $('#pastList').innerHTML = past.map((e) => `<div><b>${esc(e.title)}</b><small>${long(e.date)}${e.venue ? ' · ' + esc(e.venue) : ''}</small></div>`).join('');
  }

  // next event countdown
  const nextBox = $('#nextEvent'), next = upcoming.find((e) => e.date);
  if (nextBox && next) {
    const target = parse(next.date);
    const tick = () => {
      const ms = Math.max(0, target - new Date()), days = Math.floor(ms / 864e5), hrs = Math.floor(ms / 36e5) % 24, mins = Math.floor(ms / 6e4) % 60;
      nextBox.innerHTML = `<div class="next"><div><p class="lbl">Next event</p><h3>${esc(next.title)}</h3><p>${long(next.date)}${next.venue ? ' · ' + esc(next.venue) : ''}</p></div>
        <div class="count" aria-label="Time until the event"><div><b>${days}</b><span>days</span></div><div><b>${hrs}</b><span>hours</span></div><div><b>${mins}</b><span>minutes</span></div></div></div>`;
    };
    tick(); setInterval(tick, 30000);
  }

  // ---------- activities ----------
  const ICONS = {
    mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    mask: '<path d="M4 5c3 1.5 6 1.5 9 0v6a4.5 4.5 0 0 1-9 0z"/><path d="M13 9c2.3 1 4.7 1 7 0v5a4.5 4.5 0 0 1-7.4 3.4"/><path d="M6.5 9h1M9.5 9h1M7 12.5c.8.7 1.7.7 2.5 0"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 17h6v4H9z"/>',
    paper: '<path d="M4 5h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4"/>',
  };
  const acts = $('#actList');
  if (acts) acts.innerHTML = (S.activities || []).map((a) => `<div class="act"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[a.icon] || ''}</svg><div><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></div></div>`).join('');

  // ---------- news ----------
  const newsEl = $('#newsList');
  if (newsEl) {
    const news = [...(S.news || [])].sort((a, b) => b.date.localeCompare(a.date));
    newsEl.innerHTML = news.length ? limit(newsEl, news).map((n) => `<article class="post"><time datetime="${esc(n.date)}">${long(n.date)}</time>
      <div><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p>${n.image ? `<button class="pic" type="button" data-lb="${esc(n.image)}" data-cap="${esc(n.title)}" aria-label="Open the photo for ${esc(n.title)}"><img src="${esc(n.image)}" alt="${esc(n.title)}" loading="lazy"></button>` : ''}</div></article>`).join('')
      : empty('No news yet', 'Club news will appear here.');
  }

  // ---------- newspaper ----------
  const papersEl = $('#paperList');
  if (papersEl) {
    const papers = [...(S.newspaper || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    papersEl.innerHTML = papers.length ? papers.map((p) => `<a class="paper" href="${esc(p.pdf)}" target="_blank" rel="noopener">
      <div class="cover">${p.cover ? `<img src="${esc(p.cover)}" alt="Cover of ${esc(p.title)}, ${esc(p.issue)}" loading="lazy">` : ''}</div>
      <h3>${esc(p.title)}</h3><small>${esc(p.issue)}${p.date ? ' · ' + long(p.date) : ''}</small>
      ${p.highlights && p.highlights.length ? `<ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}</a>`).join('')
      : `<div style="grid-column:1/-1">${empty('Issue 1 is being written', 'Club members are writing the first issue. It will be here as a PDF when it is published.')}</div>`;
  }

  // ---------- gallery ----------
  const galEl = $('#galleryList');
  if (galEl) {
    const albums = [...(S.gallery || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    galEl.innerHTML = albums.length ? albums.map((al) => `<div class="album"><div class="album-h"><h2 class="subhead" style="margin:0">${esc(al.album)}</h2><small>${al.date ? long(al.date) : ''}</small></div>
      <div class="grid">${al.photos.map((p) => `<button type="button" data-lb="${esc(p.src)}" data-cap="${esc(p.caption || al.album)}" aria-label="Open photo: ${esc(p.caption || al.album)}"><img src="${esc(p.src)}" alt="${esc(p.caption || al.album)}" loading="lazy"></button>`).join('')}</div></div>`).join('')
      : empty('No albums yet', 'Photographs from our first event will be here soon after it takes place.');
  }

  // ---------- leaders ----------
  const leadEl = $('#leaderList');
  if (leadEl) {
    const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    leadEl.innerHTML = (S.leaders || []).map((l) => `<div class="leader"><div class="ph">${l.photo ? `<img src="${esc(l.photo)}" alt="${esc(l.name)}">` : esc(initials(l.name))}</div>
      <b>${esc(l.name)}</b><span>${esc(l.position)}</span>${l.bio ? `<p>${esc(l.bio)}</p>` : ''}</div>`).join('');
  }

  // ---------- photo viewer ----------
  const lb = $('#lightbox');
  const items = [...document.querySelectorAll('[data-lb]')];
  if (lb && items.length) {
    const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let cur = 0, opener = null;
    const show = (i) => { cur = (i + items.length) % items.length; img.src = items[cur].dataset.lb; img.alt = items[cur].dataset.cap || ''; cap.textContent = items[cur].dataset.cap || ''; };
    const open = (i) => { opener = items[i]; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.lb-close').focus(); };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    const single = items.length < 2;
    lb.querySelector('.lb-prev').hidden = single; lb.querySelector('.lb-next').hidden = single;
    items.forEach((el, i) => el.addEventListener('click', () => open(i)));
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(cur - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(cur + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft' && !single) show(cur - 1);
      if (e.key === 'ArrowRight' && !single) show(cur + 1);
    });
  }
})();
