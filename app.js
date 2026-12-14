/* English Club website: fills each page from data.js and runs the buttons.
   Do not edit; change data.js instead. */
(function () {
  const S = window.SITE || {};
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parse = (d) => (d ? new Date(d + 'T00:00:00') : null);
  const long = (d) => parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayKey = keyOf(today);
  const limit = (el, list) => (el && el.dataset.limit ? list.slice(0, +el.dataset.limit) : list);
  const empty = (title, text) => `<div class="empty"><img src="assets/logo.png" alt=""><div><b>${title}</b>${text}</div></div>`;
  const svg = (p, sw = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I = {
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  };
  const club = S.club || {};

  // ---------- theme switch (light by default, remembered) ----------
  const root = document.documentElement, themeBtn = $('.theme-btn');
  const setTheme = (t) => {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (themeBtn) { themeBtn.setAttribute('aria-pressed', t === 'dark'); themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'); }
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t === 'dark' ? '#170a0d' : '#6d1220';
  };
  setTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  if (themeBtn) themeBtn.addEventListener('click', () => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  // ---------- header shadow on scroll ----------
  const head = $('.site-head');
  const onScroll = () => head && head.classList.toggle('scrolled', window.scrollY > 8);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  // ---------- mobile menu ----------
  const burger = $('.burger'), menu = $('#menu');
  const setMenu = (open) => {
    if (open && head) menu.style.top = head.offsetHeight + 'px';
    menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (burger && menu) {
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
    window.addEventListener('resize', () => { if (window.innerWidth > 1040 && menu.classList.contains('open')) setMenu(false); });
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
  const chips = $('#mottoChips');
  if (chips && club.motto) chips.innerHTML = club.motto.split('·').map((w) => w.trim()).filter(Boolean).map((w) => `<li>${esc(w)}</li>`).join('');

  // ---------- events ----------
  const events = S.events || [];
  const upcoming = events.filter((e) => !e.date || parse(e.date) >= today).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const past = events.filter((e) => e.date && parse(e.date) < today).sort((a, b) => b.date.localeCompare(a.date));
  const daysTo = (d) => Math.round((parse(d) - today) / 864e5);
  const evCard = (e) => {
    const d = parse(e.date);
    const box = d ? `<div class="date" aria-hidden="true"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })}</span></div>`
      : `<div class="date tba" aria-hidden="true"><b>TBA</b><span>Soon</span></div>`;
    let pill = '';
    if (d) { const n = daysTo(e.date); pill = n === 0 ? '<span class="pill soon">Today</span>' : n === 1 ? '<span class="pill soon">Tomorrow</span>' : n > 1 && n <= 14 ? `<span class="pill soon">In ${n} days</span>` : ''; }
    else pill = '<span class="pill">Date to be set</span>';
    const meta = [
      `<span>${svg(I.cal)}${d ? long(e.date) : 'Date to be announced'}</span>`,
      e.time ? `<span>${svg(I.clock)}${esc(e.time)}</span>` : '',
      e.venue ? `<span>${svg(I.pin)}${esc(e.venue)}</span>` : '',
    ].join('');
    return `<article class="ev reveal"><div class="ev-top">${box}${pill}</div><h3>${esc(e.title)}</h3><p class="meta">${meta}</p><p>${esc(e.text)}</p>
      ${e.poster ? `<button class="poster" type="button" data-lb="${esc(e.poster)}" data-cap="${esc(e.title)}" aria-label="Open the poster for ${esc(e.title)}"><img src="${esc(e.poster)}" alt="Poster: ${esc(e.title)}" loading="lazy"></button>` : ''}</article>`;
  };
  const tbdList = $('#tbdList');
  const evList = $('#eventList');
  if (evList) {
    // On the Events page the undated events have their own list under the calendar.
    const list = tbdList ? upcoming.filter((e) => e.date) : upcoming;
    evList.innerHTML = list.length ? limit(evList, list).map(evCard).join('')
      : tbdList ? empty('No dates confirmed yet', 'Planned events are listed under “Date to be set” in the calendar section above.')
      : empty('No events announced yet', 'New events go up here as soon as their dates are confirmed.');
  }
  if (tbdList) {
    const tbd = upcoming.filter((e) => !e.date);
    if (tbd.length) { $('#tbdWrap').hidden = false; tbdList.innerHTML = tbd.map(evCard).join(''); }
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
      nextBox.innerHTML = `<div class="next"><div><p class="lbl">Next event</p><h3>${esc(next.title)}</h3><p>${long(next.date)}${next.time ? ' · ' + esc(next.time) : ''}${next.venue ? ' · ' + esc(next.venue) : ''}</p></div>
        <div class="count" role="timer" aria-label="Time until the event: ${days} days, ${hrs} hours, ${mins} minutes"><div><b>${days}</b><span>days</span></div><div><b>${hrs}</b><span>hours</span></div><div><b>${mins}</b><span>minutes</span></div></div></div>`;
    };
    tick(); setInterval(tick, 30000);
  }

  // ---------- events calendar (Events page) ----------
  // Month view built from the dated events in data.js. Structure and keyboard
  // behaviour adapted from the 21st.dev "Editorial Calendar" (plain JS, no React).
  const calEl = $('#cal'), agendaEl = $('#agenda');
  if (calEl && agendaEl) {
    const byDay = {};
    events.filter((e) => e.date).forEach((e) => { (byDay[e.date] = byDay[e.date] || []).push(e); });
    const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const WD_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    let month = new Date(today.getFullYear(), today.getMonth(), 1);
    let selected = null, focusKey = todayKey, dir = 0;
    const nextDated = upcoming.find((e) => e.date);
    const agItem = (e) => `<li><b>${esc(e.title)}</b><small>${long(e.date)}${e.time ? ' · ' + esc(e.time) : ''}${e.venue ? ' · ' + esc(e.venue) : ''}</small>${e.text ? `<p>${esc(e.text)}</p>` : ''}</li>`;
    const jumpBtn = () => nextDated ? `<button class="btn btn-ghost ag-next" type="button" data-jump="${esc(nextDated.date)}">Next: ${esc(nextDated.title)}${svg(I.right, 2)}</button>` : '';

    const renderAgenda = () => {
      const label = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      if (selected) {
        const list = byDay[selected] || [];
        agendaEl.innerHTML = `<p class="eyebrow">Selected day</p><h3>${long(selected)}</h3>
          ${list.length ? `<ul>${list.map(agItem).join('')}</ul>` : `<p class="ag-empty">No club event on this day.</p>${jumpBtn()}`}`;
      } else {
        const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-`;
        const list = events.filter((e) => e.date && e.date.startsWith(prefix)).sort((a, b) => a.date.localeCompare(b.date));
        agendaEl.innerHTML = `<p class="eyebrow">This month</p><h3>${label}</h3><p class="ag-sub">${list.length ? `${list.length} event${list.length > 1 ? 's' : ''}` : 'No dated events yet'}</p>
          ${list.length ? `<ul>${list.map(agItem).join('')}</ul>` : `<p class="ag-empty">Nothing on the calendar this month. Planned events without a date are listed below.</p>${jumpBtn()}`}`;
      }
      const j = agendaEl.querySelector('[data-jump]');
      if (j) j.addEventListener('click', () => goTo(j.dataset.jump, true));
    };

    const render = (focusAfter) => {
      const y = month.getFullYear(), m = month.getMonth();
      const total = new Date(y, m + 1, 0).getDate();
      const offset = (new Date(y, m, 1).getDay() + 6) % 7; // weeks start on Monday
      const label = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
      if (!focusKey.startsWith(`${y}-${String(m + 1).padStart(2, '0')}-`)) focusKey = keyOf(new Date(y, m, 1));
      let cells = WD.map((w, i) => `<div class="cal-wd" role="columnheader" aria-label="${WD_LONG[i]}">${w}</div>`).join('');
      const rows = Math.ceil((offset + total) / 7);
      let html = '';
      for (let r = 0; r < rows; r++) {
        html += '<div role="row" style="display:contents">';
        for (let c = 0; c < 7; c++) {
          const n = r * 7 + c - offset + 1;
          if (n < 1 || n > total) { html += '<div class="cal-cell" role="gridcell"></div>'; continue; }
          const d = new Date(y, m, n), k = keyOf(d), evs = byDay[k] || [];
          const cls = ['cal-day', evs.length ? 'has-ev' : '', d < today ? 'past-day' : ''].filter(Boolean).join(' ');
          const aria = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + (evs.length ? `, ${evs.length} event${evs.length > 1 ? 's' : ''}: ${evs.map((e) => e.title).join(', ')}` : '');
          html += `<div class="cal-cell" role="gridcell"><button type="button" class="${cls}" data-k="${k}" tabindex="${k === focusKey ? 0 : -1}" aria-label="${esc(aria)}" aria-selected="${selected === k}"${k === todayKey ? ' aria-current="date"' : ''}>${n}</button></div>`;
        }
        html += '</div>';
      }
      calEl.innerHTML = `
        <div class="cal-top"><span class="cal-month" aria-hidden="true">${month.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3)}</span>
          <div class="cal-nav"><button type="button" data-nav="-1" aria-label="Previous month">${svg(I.left, 2)}</button><button type="button" class="cal-today" data-nav="0">Today</button><button type="button" data-nav="1" aria-label="Next month">${svg(I.right, 2)}</button></div></div>
        <div class="cal-sub"><h3 class="cal-label" id="calLabel" aria-live="polite">${label}</h3></div>
        <div class="cal-grid${dir ? ' anim' : ''}" style="--dir:${dir * 14}px" role="grid" aria-labelledby="calLabel"><div role="row" style="display:contents">${cells}</div>${html}</div>
        <div class="cal-legend"><span><i class="l-ev"></i>Club event</span><span><i class="l-today"></i>Today</span></div>`;
      calEl.querySelectorAll('[data-nav]').forEach((b) => b.addEventListener('click', () => {
        const v = +b.dataset.nav;
        if (v === 0) { selected = null; goTo(todayKey, false); return; }
        dir = v; month = new Date(y, m + v, 1); selected = null; render(); renderAgenda();
      }));
      calEl.querySelectorAll('.cal-day').forEach((b) => {
        b.addEventListener('click', () => { selected = selected === b.dataset.k ? null : b.dataset.k; focusKey = b.dataset.k; dir = 0; render(b.dataset.k); renderAgenda(); });
        b.addEventListener('keydown', keys);
      });
      if (focusAfter) { const f = calEl.querySelector(`[data-k="${focusAfter}"]`); if (f) f.focus(); }
    };

    const goTo = (k, select) => {
      const d = parse(k), nm = new Date(d.getFullYear(), d.getMonth(), 1);
      dir = nm > month ? 1 : nm < month ? -1 : 0;
      month = nm; focusKey = k; if (select) selected = k;
      render(select ? k : null); renderAgenda();
    };

    function keys(e) {
      const d = parse(e.currentTarget.dataset.k), y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
      const wd = (d.getDay() + 6) % 7;
      const map = { ArrowRight: [y, m, day + 1], ArrowLeft: [y, m, day - 1], ArrowDown: [y, m, day + 7], ArrowUp: [y, m, day - 7],
        Home: [y, m, day - wd], End: [y, m, day + 6 - wd], PageUp: [y, m - 1, Math.min(day, new Date(y, m, 0).getDate())], PageDown: [y, m + 1, Math.min(day, new Date(y, m + 2, 0).getDate())] };
      if (!map[e.key]) return;
      e.preventDefault();
      const t = new Date(...map[e.key]), tk = keyOf(t), nm = new Date(t.getFullYear(), t.getMonth(), 1);
      dir = nm > month ? 1 : nm < month ? -1 : 0; month = nm; focusKey = tk;
      render(tk); if (dir) renderAgenda();
    }

    render(); renderAgenda();
  }

  // ---------- activities ----------
  const ICONS = {
    mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    mask: '<path d="M4 5c3 1.5 6 1.5 9 0v6a4.5 4.5 0 0 1-9 0z"/><path d="M13 9c2.3 1 4.7 1 7 0v5a4.5 4.5 0 0 1-7.4 3.4"/><path d="M6.5 9h1M9.5 9h1M7 12.5c.8.7 1.7.7 2.5 0"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 17h6v4H9z"/>',
    paper: '<path d="M4 5h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4"/>',
  };
  const acts = $('#actList');
  if (acts) acts.innerHTML = (S.activities || []).map((a, i) => `<div class="act reveal"><span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${svg(ICONS[a.icon] || '', 1.6)}<h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></div>`).join('');

  // ---------- news ----------
  const newsEl = $('#newsList');
  if (newsEl) {
    const news = [...(S.news || [])].sort((a, b) => b.date.localeCompare(a.date));
    newsEl.innerHTML = news.length ? limit(newsEl, news).map((n) => `<article class="post reveal"><time class="pill" datetime="${esc(n.date)}">${long(n.date)}</time>
      <h3>${esc(n.title)}</h3><p>${esc(n.text)}</p>${n.image ? `<button class="pic" type="button" data-lb="${esc(n.image)}" data-cap="${esc(n.title)}" aria-label="Open the photo for ${esc(n.title)}"><img src="${esc(n.image)}" alt="${esc(n.title)}" loading="lazy"></button>` : ''}</article>`).join('')
      : empty('No news yet', 'Club news will appear here.');
  }

  // ---------- newspaper ----------
  const papersEl = $('#paperList');
  if (papersEl) {
    const papers = [...(S.newspaper || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    papersEl.innerHTML = papers.length ? papers.map((p) => `<a class="paper reveal" href="${esc(p.pdf)}" target="_blank" rel="noopener">
      <div class="cover">${p.cover ? `<img src="${esc(p.cover)}" alt="Cover of ${esc(p.title)}, ${esc(p.issue)}" loading="lazy">` : ''}</div>
      <h3>${esc(p.title)}</h3><small>${esc(p.issue)}${p.date ? ' · ' + long(p.date) : ''}</small>
      ${p.highlights && p.highlights.length ? `<ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}</a>`).join('')
      : empty('Issue 1 is being written', 'Club members are writing the first issue. It will be here as a PDF when it is published.');
  }

  // ---------- gallery ----------
  const galEl = $('#galleryList');
  if (galEl) {
    const albums = [...(S.gallery || [])].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    galEl.innerHTML = albums.length ? albums.map((al) => `<div class="album reveal"><div class="album-h"><h2>${esc(al.album)}</h2><small>${al.date ? long(al.date) : ''}</small></div>
      <div class="grid">${al.photos.map((p) => `<button type="button" data-lb="${esc(p.src)}" data-cap="${esc(p.caption || al.album)}" aria-label="Open photo: ${esc(p.caption || al.album)}"><img src="${esc(p.src)}" alt="${esc(p.caption || al.album)}" loading="lazy"></button>`).join('')}</div></div>`).join('')
      : empty('No albums yet', 'Photographs from our first event will be here soon after it takes place.');
  }

  // ---------- leaders ----------
  const leadEl = $('#leaderList');
  if (leadEl) {
    const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
    leadEl.innerHTML = (S.leaders || []).map((l) => `<div class="leader reveal"><div class="ph">${l.photo ? `<img src="${esc(l.photo)}" alt="${esc(l.name)}">` : `<span aria-hidden="true">${esc(initials(l.name))}</span>`}</div>
      <b>${esc(l.name)}</b><span class="pill">${esc(l.position)}</span>${l.bio ? `<p>${esc(l.bio)}</p>` : ''}</div>`).join('');
  }

  // ---------- motion: GSAP (motion.js), or the simple scroll reveal below ----------
  try { window.motionOn = !!(window.startMotion && window.startMotion()); } catch (e) { window.motionOn = false; }
  if (!window.motionOn) root.classList.remove('motion');
  const reveals = window.motionOn ? [] : [...document.querySelectorAll('.reveal')];
  reveals.forEach((el) => {
    const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.classList.contains('reveal')) : [];
    const i = sibs.indexOf(el); if (i > 0) el.style.transitionDelay = `${Math.min(i, 5) * 70}ms`;
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => list.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));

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
