/* English Club website: page motion, built with GSAP (vendor/gsap.min.js).
   Do not edit; change data.js instead.
   app.js calls startMotion() once the page is filled. If GSAP cannot load, or the
   visitor asked their device for less motion, the simple CSS in style.css is used. */
window.startMotion = function () {
  const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger, root = document.documentElement;
  if (!gsap || !ScrollTrigger || !root.classList.contains('motion')) return false;
  gsap.registerPlugin(ScrollTrigger);
  // On a slow phone, skip ahead instead of playing slowly, so text is never hidden for long.
  gsap.ticker.lagSmoothing(500, 250);
  const all = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = '(prefers-reduced-motion: no-preference)';
  const mm = gsap.matchMedia();

  // Wrap each plain word of a heading so the words can move one by one.
  const words = (h) => {
    [...h.childNodes].forEach((n) => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).filter(Boolean).forEach((t) => {
        if (!t.trim()) { f.append(' '); return; }
        const s = document.createElement('span');
        s.className = 'w'; s.textContent = t; f.append(s);
      });
      n.replaceWith(f);
    });
    return [...h.children].filter((c) => c.tagName !== 'BR');
  };

  // Count a whole number up from 0. The final text is put back exactly as it was.
  const countUp = (el) => {
    const end = el.textContent, m = end.match(/^(\d+)(.*)$/);
    if (!m || +m[1] < 2) return;
    const o = { v: 0 };
    gsap.to(o, {
      v: +m[1], duration: 0.9, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(o.v) + m[2]; },
      onComplete: () => { el.textContent = end; },
    });
  };

  mm.add(calm, () => {
    // ---------- page entrance ----------
    const tl = gsap.timeline({ defaults: { duration: 0.6, ease: 'power3.out' } });
    all('[data-enter]').forEach((box) => {
      if (box.classList.contains('crest-card')) {
        tl.fromTo(box, { opacity: 0, scale: 0.88, rotation: -5 }, { opacity: 1, scale: 1, rotation: 0, duration: 0.9, ease: 'back.out(1.5)' }, 0.1);
        return;
      }
      [...box.children].forEach((el, i) => {
        const at = i * 0.07;
        if (el.tagName === 'H1') {
          tl.set(el, { opacity: 1 }, 0);
          tl.fromTo(words(el), { opacity: 0, y: 44, rotation: 4 }, { opacity: 1, y: 0, rotation: 0, transformOrigin: '0% 100%', stagger: 0.09, duration: 0.7, clearProps: 'transform,opacity' }, at);
          if (el.querySelector('.hl')) tl.fromTo(el, { '--draw': 0 }, { '--draw': 1, duration: 0.7, ease: 'power2.inOut' }, 0.5);
        } else if (el.classList.contains('motto-chips')) {
          tl.set(el, { opacity: 1 }, 0);
          tl.fromTo(el.children, { opacity: 0, y: 12, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, stagger: 0.06, duration: 0.45, ease: 'back.out(2)' }, at);
        } else {
          tl.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, clearProps: 'transform' }, at);
        }
      });
    });

    // ---------- cards and headings come in as they reach the screen ----------
    ScrollTrigger.batch('.reveal, #nextEvent', {
      start: 'top 92%', once: true,
      onEnter: (els) => {
        gsap.fromTo(els, { opacity: 0, y: 34, scale: 0.98 }, {
          opacity: 1, y: 0, scale: 1, duration: 0.65, ease: 'power3.out', stagger: 0.08, overwrite: true,
          // Hand the card back to the stylesheet so its hover lift works.
          onComplete: () => {
            els.forEach((el) => el.classList.add('in'));
            gsap.set(els, { clearProps: 'opacity,transform' });
          },
        });
        els.forEach((el) => {
          if (el.matches('.facts')) all('b', el).forEach(countUp);
          if (el.id === 'nextEvent') all('.count b', el).forEach(countUp);
          const photos = all('.grid > button', el);
          if (photos.length) gsap.from(photos, { opacity: 0, scale: 0.92, duration: 0.5, ease: 'power2.out', stagger: { amount: Math.min(0.6, photos.length * 0.06) }, clearProps: 'opacity,transform' });
        });
      },
    });

    // Pictures and fonts change the page height when they arrive.
    const refresh = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
    const onLoad = (e) => { if (e.target.tagName === 'IMG') refresh.restart(true); };
    document.addEventListener('load', onLoad, true);
    if (document.fonts) document.fonts.ready.then(() => refresh.restart(true));

    // The visitor switched to "less motion" while the page was open: show everything.
    return () => {
      document.removeEventListener('load', onLoad, true);
      root.classList.remove('motion');
      all('.reveal').forEach((el) => el.classList.add('in'));
    };
  });

  // ---------- the crest drifts a little as you scroll (wide screens) ----------
  mm.add(calm + ' and (min-width: 861px)', () => {
    const crest = document.querySelector('.crest-card');
    if (crest) gsap.to(crest, { y: 70, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
  });
  return true;
};
