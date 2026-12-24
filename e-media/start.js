/* light or dark, before anything is drawn: the member's own choice, or else what the phone uses */
(() => {
  let t = null; try { t = localStorage.getItem('em-theme'); } catch (e) { /* storage off */ }
  window.setLook = (l) => { document.documentElement.dataset.theme = l; document.querySelector('meta[name="theme-color"]').content = l === 'dark' ? '#0c1014' : '#ffffff'; };
  window.setTint = (k) => { document.documentElement.dataset.tint = ['neon', 'fresh'].includes(k) ? k : 'club'; };
  let k = null; try { k = localStorage.getItem('em-tint'); } catch (e) { /* storage off */ } setTint(k);
  setLook(t === 'light' || t === 'dark' ? t : matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
})();
