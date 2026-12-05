(function () {
  const S = window.SITE;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parse = (d) => (d ? new Date(d + 'T00:00:00') : null);
  const long = (d) => parse(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const logoEmpty = (msg) => `<div class="empty"><img src="assets/logo.png" alt="">${msg}</div>`;

  // simple text fields
  document.querySelectorAll('[data-k]').forEach((el) => {
    const v = el.dataset.k.split('.').reduce((o, k) => o && o[k], S);
    if (el.dataset.k === 'club.year') el.textContent = 'Academic Year ' + v; else el.textContent = v || '';
  });
  $('#yr').textContent = new Date().getFullYear();

  // events
  const upcoming = S.events.filter((e) => !e.date || parse(e.date) >= today)
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  const past = S.events.filter((e) => e.date && parse(e.date) < today).sort((a, b) => b.date.localeCompare(a.date));
  $('#eventList').innerHTML = upcoming.length ? upcoming.map((e) => {
    const d = parse(e.date);
    const box = d ? `<div class="date"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })} ${d.getFullYear()}</span></div>`
      : `<div class="date tba"><b>TBA</b><span>Date soon</span></div>`;
    const meta = [d ? long(e.date) : 'Date to be announced', e.time, e.venue].filter(Boolean).map(esc).join(' · ');
    return `<article class="ev reveal">${box}<div><h3>${esc(e.title)}</h3><div class="meta">${meta}</div><p>${esc(e.text)}</p></div>
      ${e.poster ? `<img class="poster" src="${esc(e.poster)}" alt="Poster: ${esc(e.title)}" data-lb="${esc(e.poster)}" data-cap="${esc(e.title)}">` : ''}</article>`;
  }).join('') : logoEmpty('New events will be announced soon. Check back here!');
  if (past.length) {
    $('#pastWrap').hidden = false;
    $('#pastList').innerHTML = past.map((e) => `<div><b>${esc(e.title)}</b><small>${long(e.date)}${e.venue ? ' · ' + esc(e.venue) : ''}</small></div>`).join('');
  }

  // next event countdown
  const next = upcoming.find((e) => e.date);
  if (next) {
    const target = parse(next.date);
    const tick = () => {
      const ms = Math.max(0, target - new Date()), days = Math.floor(ms / 864e5), hrs = Math.floor(ms / 36e5) % 24, mins = Math.floor(ms / 6e4) % 60;
      $('#nextEvent').innerHTML = `<div><div class="lbl">Next event</div><h3>${esc(next.title)}</h3><div style="color:var(--muted)">${long(next.date)}${next.venue ? ' · ' + esc(next.venue) : ''}</div></div>
        <div class="count"><div><b>${days}</b><span>Days</span></div><div><b>${hrs}</b><span>Hours</span></div><div><b>${mins}</b><span>Mins</span></div></div>`;
    };
    tick(); setInterval(tick, 30000);
  }

  // activities
  const ICONS = {
    mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    mask: '<path d="M4 5c3 1.5 6 1.5 9 0v6a4.5 4.5 0 0 1-9 0z"/><path d="M13 9c2.3 1 4.7 1 7 0v5a4.5 4.5 0 0 1-7.4 3.4"/><path d="M6.5 9h1M9.5 9h1M7 12.5c.8.7 1.7.7 2.5 0"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z"/>',
    paper: '<path d="M4 5h13v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v10a2 2 0 0 1-2 2M7 9h7M7 13h7M7 17h4"/>',
  };
  $('#actList').innerHTML = S.activities.map((a) => `<div class="act reveal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICONS[a.icon] || ''}</svg><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></div>`).join('');

  // news
  const news = [...S.news].sort((a, b) => b.date.localeCompare(a.date));
  $('#newsList').innerHTML = news.length ? news.map((n) => `<article class="post reveal">${n.image ? `<img src="${esc(n.image)}" alt="" loading="lazy">` : ''}
    <div><time>${long(n.date)}</time><h3>${esc(n.title)}</h3><p>${esc(n.text)}</p></div></article>`).join('') : logoEmpty('No news yet.');

  // gallery
  const lbItems = [];
  const albums = [...S.gallery].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('#galleryList').innerHTML = albums.length ? albums.map((al) => `<div class="album reveal"><div class="album-h"><h3>${esc(al.album)}</h3><small>${al.date ? long(al.date) : ''}</small></div>
    <div class="grid">${al.photos.map((p) => `<button data-lb="${esc(p.src)}" data-cap="${esc(p.caption || al.album)}"><img src="${esc(p.src)}" alt="${esc(p.caption || al.album)}" loading="lazy"></button>`).join('')}</div></div>`).join('')
    : logoEmpty('Photos from our events will appear here after our first event.');

  // newspaper
  const papers = [...S.newspaper].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('#paperList').innerHTML = papers.length ? papers.map((p) => `<a class="paper reveal" href="${esc(p.pdf)}" target="_blank" rel="noopener">
    <div class="cover">${p.cover ? `<img src="${esc(p.cover)}" alt="Cover of ${esc(p.title)} ${esc(p.issue)}" loading="lazy">` : ''}</div>
    <h3>${esc(p.title)}</h3><small>${esc(p.issue)}${p.date ? ' · ' + long(p.date) : ''}</small>
    ${p.highlights && p.highlights.length ? `<ul>${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}</a>`).join('')
    : `<div style="grid-column:1/-1">${logoEmpty('Our first issue is being written by club members. Coming soon!')}</div>`;

  // leaders
  const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  $('#leaderList').innerHTML = S.leaders.map((l) => `<div class="leader reveal"><div class="ph">${l.photo ? `<img src="${esc(l.photo)}" alt="${esc(l.name)}">` : esc(initials(l.name))}</div><b>${esc(l.name)}</b><span>${esc(l.position)}</span></div>`).join('');

  // join
  $('#joinBtn').innerHTML = S.club.joinFormUrl
    ? `<a class="btn btn-gold" href="${esc(S.club.joinFormUrl)}" target="_blank" rel="noopener">Fill in the application form</a>`
    : `<p class="note">Online registration opens soon. Until then, ask any club leader for a paper application form.</p>`;

  // lightbox
  const lb = $('#lightbox'), lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption');
  document.querySelectorAll('[data-lb]').forEach((el) => lbItems.push(el));
  let cur = 0;
  const show = (i) => { cur = (i + lbItems.length) % lbItems.length; lbImg.src = lbItems[cur].dataset.lb; lbCap.textContent = lbItems[cur].dataset.cap || ''; lb.hidden = false; };
  lbItems.forEach((el, i) => el.addEventListener('click', () => show(i)));
  lb.querySelector('.lb-close').onclick = () => (lb.hidden = true);
  lb.querySelector('.lb-prev').onclick = () => show(cur - 1);
  lb.querySelector('.lb-next').onclick = () => show(cur + 1);
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.hidden = true; });
  document.addEventListener('keydown', (e) => { if (lb.hidden) return; if (e.key === 'Escape') lb.hidden = true; if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });

  // mobile menu
  const burger = $('.burger'), links = $('.links');
  burger.onclick = () => { const o = links.classList.toggle('open'); burger.setAttribute('aria-expanded', o); };
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => links.classList.remove('open')));

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
})();
