import Lenis from 'lenis';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, pin = root.classList.contains('pin');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches, small = matchMedia('(max-width:860px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  /* smooth wheel scrolling on desktop; touch keeps native momentum */
  let lenis = null;
  if (fine && pin) { lenis = new Lenis({ lerp: .1 }); const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  const lock = on => { document.body.classList.toggle('locked', on); if (lenis) on ? lenis.stop() : lenis.start(); };
  const goTo = y => lenis ? lenis.scrollTo(y, { duration: 1.5 }) : scrollTo({ top: y, behavior: pin ? 'smooth' : 'auto' });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = $(a.hash); if (!el) return;
    e.preventDefault(); goTo(a.hash === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - (a.hash === '#sketch' ? 90 : 0));
    history.replaceState(null, '', a.hash);
  });

  /* loader: the three letters arrive as the page loads, then the curtain lifts off the same mark in 3D */
  const loader = $('#loader');
  if (!pin) loader.remove();
  else {
    const num = $('#ldn'), letters = ['.l-zai', '.l-ya', '.l-nun'].map(s => $(s, loader)), t0 = performance.now();
    let target = 30, shown = 0; lock(true);
    document.fonts.ready.then(() => target += 20);
    const tick = now => {
      const el = now - t0; if (window.__sceneReady || el > 7000) target = 100;
      shown += (Math.min(target, el / 1500 * 100) - shown) * .12; if (target === 100 && el > 1500 && shown > 99) shown = 100;
      num.textContent = Math.round(shown); letters.forEach((l, i) => l.classList.toggle('on', shown > 18 + i * 28));
      if (shown < 100) return requestAnimationFrame(tick);
      setTimeout(() => { loader.classList.add('out'); window.__go = true; }, 250);
      setTimeout(() => { loader.remove(); root.classList.add('enter', 'ready'); root.classList.remove('loading'); loader.style.display = 'none'; lock(false); }, 1050);
      setTimeout(() => root.classList.remove('enter'), 2700);
    };
    // the curtain keeps its own display while .loading is removed
    loader.style.display = 'block'; requestAnimationFrame(tick);
  }
  if (!pin) root.classList.add('ready');

  /* rise in */
  const rv = $$('.rv'); rv.forEach(el => el.style.setProperty('--i', [...el.parentNode.children].filter(c => c.classList.contains('rv')).indexOf(el) % 4));
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  [...rv, $('#rev')].forEach(el => seen.observe(el));

  /* ---- the opening: five beats on one pinned screen ---- */
  const track = $('#track'), ground = $('.ground'), beats = $$('.beat'), jump = $('.letters'), pnum = $('#pnum'), vid = $('#chvid');
  const LEN = [.7, 1.1, 1.6, 1.6, 1.5], SUM = LEN.reduce((a, b) => a + b), START = LEN.map((_, i) => LEN.slice(0, i).reduce((a, b) => a + b, 0) / SUM);
  // white area per beat as [start, end] insets in %, left/right on wide screens and top/bottom on phones
  const AREA = () => small.matches ? [[47, 0], [100, 0], [100, 0], [0, 0], [0, 100]] : [[50, 0], [100, 0], [100, 0], [0, 0], [0, 100]];
  const fmt = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 0 });
  const nav = $('#nav'), tab = $('.tabbar');
  const thumb = (bar, a) => { const t = $('.thumb', bar); $$('a,button', bar).forEach(l => l === a ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); if (!a) { t.style.opacity = 0; return; } t.style.opacity = 1; t.style.width = a.offsetWidth + 'px'; t.style.transform = `translateX(${a.offsetLeft}px)`; };
  const secs = ['work', 'films', 'services', 'about', 'experience', 'contact'].map(id => document.getElementById(id));
  const px = $$('.ph img');
  let beat = -1, curSec = '', lastY = scrollY, queued = false;
  if (!fine) vid.src = 'assets/video/preview-blanco.mp4';
  const onScroll = () => {
    queued = false; const y = scrollY, vh = innerHeight;
    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > vh * .5); lastY = y; }
    if (pin) {
      const r = track.getBoundingClientRect(), p = clamp(-r.top / (r.height - ground.parentNode.offsetHeight));
      let i = 4; while (i && p < START[i]) i--;
      const f = clamp((p - START[i]) * SUM / LEN[i]), last = i === 4, m = last ? 0 : ss((f - .7) / .3);
      window.__q = { i, f, m };
      if (r.bottom > -50) {
        const A = AREA(), a = A[i], b = A[Math.min(4, i + 1)], s = a[0] + (b[0] - a[0]) * m, e = a[1] + (b[1] - a[1]) * m;
        // content to websites: black enters from the far edge
        ground.style.clipPath = small.matches ? `inset(${s}% 0 ${e}% 0)` : `inset(0 ${e}% 0 ${s}%)`;
        const hf = i ? 1 : f; beats[0].style.setProperty('--hx', (-ss(hf / .8) * 60) + 'vw'); beats[0].style.setProperty('--ho', clamp(1 - hf * 2.4));
        beats.forEach((el, n) => {
          const on = n === i, vis = on && (n === 0 || (f > .03 && (last || f < .74)));
          el.classList.toggle('is-on', on); el.classList.toggle('is-in', vis); el.inert = !vis && !(n === 0 && on);
          if (on && n > 1) { el.style.setProperty('--py', ((.38 - f) * (small.matches ? 34 : 110)).toFixed(1) + 'px'); el.classList.toggle('settled', f > .2); }
        });
        const g = ss((f - .05) / .45);
        if (i === 2) { pnum.textContent = fmt.format(488555 + (606049 - 488555) * g); $$('.pf-bars i').forEach((b, n) => b.style.setProperty('--g', n ? .806 + .194 * g : 1)); }
        if (i === 4) beats[4].style.setProperty('--b', (ss((f - .18) / .5) * 100).toFixed(1) + '%');
        if (i === 3) { if (!vid.src) vid.src = 'assets/video/preview-blanco.mp4'; if (vid.paused) vid.play().catch(() => {}); } else if (!vid.paused) vid.pause();
        jump.classList.toggle('show', i > 1 && r.bottom > vh);
        if (i !== beat) { beat = i; thumb(jump, i > 1 ? $(`[data-go="${i}"]`) : null); }
      }
      px.forEach(el => { const b = el.parentNode.getBoundingClientRect(); if (b.bottom > -60 && b.top < vh + 60) el.style.translate = `0 ${(((b.top + b.height / 2) / vh - .5) * -6).toFixed(2)}%`; });
      tab.classList.toggle('away', y < vh * .6);
    }
    let cur = ''; secs.forEach(s => { if (s.getBoundingClientRect().top < vh * .45) cur = s.id; });
    if (cur !== curSec) { curSec = cur; [$('.nav-links'), tab].forEach(b => thumb(b, $(`a[href="#${cur}"]`, b))); }
  };
  jump.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; const n = +b.dataset.go; goTo(track.offsetTop + (START[n] + LEN[n] / SUM * .45) * (track.offsetHeight - innerHeight)); });
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { curSec = null; beat = -1; onScroll(); }); document.fonts.ready.then(() => { curSec = null; beat = -1; onScroll(); }); onScroll();

  /* edge refraction: only Chromium draws an SVG filter behind an element, others keep the plain blur */
  if (fine && pin && navigator.userAgentData && navigator.userAgentData.brands.some(b => b.brand === 'Chromium')) {
    const c = document.createElement('canvas'), W = c.width = 256, H = c.height = 256, x = c.getContext('2d'), d = x.createImageData(W, H);
    const bend = v => { const e = .16; return v < e ? (1 - v / e) ** 2 : v > 1 - e ? -((1 - (1 - v) / e) ** 2) : 0; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4; d.data[k] = 128 + bend(i / (W - 1)) * 127; d.data[k + 1] = 128 + bend(j / (H - 1)) * 127; d.data[k + 2] = 128; d.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); $('#lensmap').setAttribute('href', c.toDataURL());
    $$('.pf.lens').forEach(el => { el.style.backdropFilter = 'url(#lens) blur(7px) saturate(1.5)'; });
  }

  /* film cards: silent preview on hover */
  if (fine && pin) $$('.film').forEach(card => {
    let v;
    card.addEventListener('pointerenter', () => {
      if (!v) { v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: `assets/video/preview-${card.dataset.video}.mp4`, className: 'film-prev' }); $('.film-f', card).insertBefore(v, $('.film-play', card)); v.addEventListener('playing', () => card.classList.add('live')); }
      v.play().catch(() => {});
    });
    card.addEventListener('pointerleave', () => { if (v) { v.pause(); card.classList.remove('live'); } });
  });

  /* film player */
  const dlg = $('#dlg'), body = $('#dlg-body'), names = { blanco: 'Blanco', 'golden-jaguar': 'Golden Jaguar', igoodco: 'iGoodCo' };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-video]'); if (!b) return; const k = b.dataset.video;
    body.replaceChildren(Object.assign(document.createElement('video'), { src: `assets/video/${k}.mp4`, poster: `assets/img/poster-${k}.webp`, controls: true, autoplay: true, playsInline: true }));
    $('#dlg-title').textContent = names[k]; dlg.showModal(); lock(true);
  });
  $('.dlg-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { body.replaceChildren(); lock(false); });

  /* calculator */
  const rm = n => 'RM' + fmt.format(n), ids = ['traffic', 'conversion', 'aov'];
  const lab = () => {
    const [t, c, a] = ids.map(id => { const el = $('#' + id); el.style.setProperty('--f', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); return +el.value; });
    $('#traffic-value').textContent = fmt.format(t); $('#conversion-value').textContent = c.toFixed(1) + '%'; $('#aov-value').textContent = rm(a);
    $('#lab-revenue').textContent = rm(t * c / 100 * a); $('#lab-orders').textContent = fmt.format(t * c / 100); $('#lab-plus').textContent = rm(t / 100 * a);
  };
  ids.forEach(id => $('#' + id).addEventListener('input', lab)); lab();

  /* website sketch */
  const KINDS = {
    cafe: ['Coffee worth the detour.', 'See the menu', ['Menu', 'Visit'], 'café'], clinic: ['Family care, close to home.', 'Book a visit', ['Doctors', 'Hours'], 'clinic'],
    boutique: ['New pieces, every week.', 'Shop new in', ['New in', 'Shop'], 'boutique'], contractor: ['Built right, on schedule.', 'Get a quote', ['Projects', 'Contact'], 'contracting business'],
  };
  const sketch = () => {
    const name = $('#biz').value.trim(), k = $('input[name=kind]:checked').value, [h, b, n, word] = KINDS[k];
    $('#v-sk').dataset.kind = k; $('#v-name').textContent = name || 'Your business'; $('#v-h').textContent = h; $('#v-btn').textContent = b;
    $$('#v-sk .sk-nav i').forEach((el, i) => el.textContent = n[i]);
    $('#sendsk').href = 'https://wa.me/601123133696?text=' + encodeURIComponent(`Hi Zain, I tried the website sketch on your site. I would like a website for my ${word}${name ? ', ' + name : ''}.`);
  };
  $('#biz').addEventListener('input', sketch); $$('input[name=kind]').forEach(r => r.addEventListener('change', sketch)); sketch();
})();
