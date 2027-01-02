import Lenis from 'lenis';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* loader: counts real loading to 100, then lifts away and lets the hero start */
  const loader = $('#loader'), veil = $('#veil');
  const start = () => { root.classList.add('ready'); window.__go = true; };
  if (!loader || reduced) { loader && loader.remove(); veil && veil.remove(); requestAnimationFrame(() => requestAnimationFrame(start)); }
  else {
    root.classList.add('loading');
    const num = $('#ldn'), bar = $('#ldb'), t0 = performance.now();
    let target = 12, shown = 0;
    document.fonts.ready.then(() => target += 24);
    if (document.readyState === 'complete') target += 24; else addEventListener('load', () => target += 24, { once: true });
    const tick = now => {
      const el = now - t0;
      if (window.__sceneReady || el > 7000) target = 100;
      const cap = Math.min(target, el / 1700 * 100);
      shown += (cap - shown) * .11; if (cap >= 100 && shown > 99.3) shown = 100;
      num.textContent = Math.round(shown); bar.style.transform = `scaleX(${(shown / 100).toFixed(3)})`;
      if (shown < 100) return requestAnimationFrame(tick);
      setTimeout(() => { loader.classList.add('out'); veil.classList.add('out'); }, 260);
      setTimeout(() => { start(); root.classList.remove('loading'); }, 880);
      setTimeout(() => { loader.remove(); veil.remove(); }, 2400);
    };
    requestAnimationFrame(tick);
  }

  /* smooth wheel scrolling on desktop; touch keeps native momentum */
  let lenis = null;
  if (fine && !reduced) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    root.classList.add('lenis-on');
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = document.querySelector(a.getAttribute('href')); if (!el) return;
    e.preventDefault();
    if (a.hash === '#disciplines') { const y = heroEl.offsetHeight * 1.06; return lenis ? lenis.scrollTo(y, { duration: 1.8 }) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }); }
    if (lenis) lenis.scrollTo(el, { offset: a.hash === '#top' ? 0 : -30, duration: 1.4 });
    else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  });
  const lock = on => { document.body.classList.toggle('locked', on); if (lenis) on ? lenis.stop() : lenis.start(); };

  /* things rise in as they enter; photos wipe open */
  const rv = $$('.sec-head>*, .case-main, .caselist li, .films-lede, .film-rail li, .lab-grid, .about-photo, .about-copy>p, .tiles li, .xp-list li, .two .sub-h, .contact-copy>*');
  rv.forEach(el => { el.classList.add('rv'); el.style.setProperty('--i', [...el.parentNode.children].indexOf(el) % 6); });
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: .06 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* glass: highlight follows the pointer */
  if (fine) document.addEventListener('pointermove', e => {
    const g = e.target.closest && e.target.closest('.glass, .card'); if (!g) return;
    const r = g.getBoundingClientRect(); g.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); g.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  /* nav lens slides to the current section */
  const bars = [$('.nav-links'), $('.tabbar')].filter(Boolean).map(el => ({ el, links: $$('a', el), lens: $('.lens', el) || el.appendChild(Object.assign(document.createElement('i'), { className: 'lens' })) }));
  const setLens = id => bars.forEach(b => {
    const a = b.links.find(l => l.hash === '#' + id);
    b.links.forEach(l => l === a ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'));
    if (!a) { b.lens.style.opacity = 0; return; }
    b.lens.style.opacity = 1; b.lens.style.width = a.offsetWidth + 'px'; b.lens.style.transform = `translateX(${a.offsetLeft}px)`;
  });

  /* scroll-driven bits */
  const disc = $('#disciplines'), sticky = $('.disc-sticky'), panels = $$('.panel'), counts = $$('.disc-count li'), nav = $('#nav');
  const words = $$('.disc-word'), chips = $$('.chip'), rail = $('.disc-rail i'), countEl = $('.disc-count'), orbs = $$('.orbs i'), plx = $$('.plx');
  const secIds = ['work', 'films', 'about', 'experience', 'contact'], secs = secIds.map(id => document.getElementById(id));
  /* the page changes colour as it scrolls: each section has its own, and the change passes through white */
  // each ground has a day and a night colour; night keeps the same rhythm: midnight, lit blue, warm bronze
  const DAY = { base: [255, 255, 255], ch: [[191, 224, 249], [255, 240, 179], [244, 249, 254]], sun: [255, 241, 184], sunl: [255, 244, 204], sky: [191, 224, 249], mist: [217, 236, 251] };
  const NIGHT = { base: [10, 17, 32], ch: [[17, 40, 68], [43, 35, 19], [12, 22, 40]], sun: [36, 30, 18], sunl: [30, 26, 19], sky: [17, 40, 68], mist: [14, 30, 52] };
  let PAL = root.dataset.mode === 'dark' ? NIGHT : DAY;
  const skin = $('.orbs'), TINTS = [['#work', 'sun'], ['.caselist', 'base'], ['#films', 'sky'], ['#playground', 'sun'], ['#about', 'mist'], ['.about .tiles', 'base'], ['#experience', 'sunl'], ['.xp-list li:nth-child(4)', 'mist'], ['#expertise', 'sun'], ['#contact', 'sky']].map(([s, c]) => ({ el: $(s), c }));
  const c01 = v => Math.min(1, Math.max(0, v)), sm = v => { v = c01(v); return v * v * (3 - 2 * v); };
  const heroEl = $('#hero');
  const via = (a, b, e) => b.map((v, i) => { const m = PAL.base[i]; return e < .5 ? a[i] + (m - a[i]) * e * 2 : m + (v - m) * (e * 2 - 1); });
  const tint = vh => {
    const CH = PAL.ch; let c = via(PAL.base, CH[0], sm((T.h - .02) / .84));
    for (const b of [1, 2]) { const e = sm((T.q - b + .14) / .28); if (e) c = via(CH[b - 1], CH[b], e); }
    for (const t of TINTS) {
      const k = c01((vh * .92 - t.el.getBoundingClientRect().top) / (vh * .5)); if (!k) break;
      c = via(c, PAL[t.c], sm(k));
    }
    return c;
  };
  /* one eased clock for everything the scroll drives: scroll sets the targets (T), this glides the page (E) towards them,
     so a hard flick or a stepped mouse wheel still reads as one continuous move */
  const T = { h: 0, q: 0, p: 0, c: PAL.base }, E = { h: 0, q: 0, p: 0, c: PAL.base };
  let near = true, running = false, first = true, prevT = 0;
  const scape = $('.scape'), layers = [...scape.children];
  const fade = (el, a) => { el.style.opacity = a.toFixed(3); el.style.visibility = a > .004 ? 'visible' : 'hidden'; };
  const draw = () => {
    skin.style.backgroundColor = `rgb(${E.c.map(v => v.toFixed(1))})`;
    // the aurora lifts and melts into the first chapter's blue
    fade(scape, 1 - sm((E.h - .32) / .36)); if (!reduced && E.h < .75) layers.forEach((el, i) => { el.style.translate = `0 ${(-E.h * [30, 34, 16, 12, 10][i]).toFixed(2)}vh`; });
    if (!near) return;
    const wide = innerWidth > 900, { h, q } = E, arrive = sm((h - .44) / .48);
    heroCopy.style.opacity = (1 - sm(h / (wide ? .5 : .32))).toFixed(3);
    fade(rail.parentNode, arrive); fade(countEl, arrive);
    panels.forEach((el, i) => {
      const a = i ? sm((q - i - .03) / .12) : arrive, b = i < 2 ? sm((q - i - .83) / .12) : 0;
      fade(el, a * (1 - b)); if (!reduced) el.style.translate = `0 ${((1 - a) * 38 - b * 38).toFixed(1)}px`;
    });
    words.forEach((w, i) => {
      const s = +w.dataset.s, a = s ? sm((q - s + .04) / .16) : sm((h - .3) / .65), b = s < 2 ? sm((q - s - .84) / .14) : 0;
      fade(w, a * (1 - b)); if (a * (1 - b) > .004) w.style.transform = `translate3d(${(i % 2 ? -46 + (E.p + h * .05) * 46 : -(E.p + h * .05) * 46).toFixed(2)}%,0,0)`;
    });
    rail.style.transform = `scaleX(${E.p.toFixed(4)})`;
    if (!reduced) chips.forEach(c => { if (Math.abs(+c.dataset.s + .5 - q) < .8) c.style.translate = `0 ${((+c.dataset.s + .5 - q) * (wide ? 140 : 64) * (+c.dataset.d || 1)).toFixed(1)}px`; });
  };
  const glide = now => {
    const k = first || reduced ? 1 : 1 - Math.exp(-Math.min(.05, (now - prevT) / 1000) * 8); prevT = now; first = false;
    let rest = 0; const go = (a, b) => { const n = a + (b - a) * k; rest = Math.max(rest, Math.abs(b - n)); return n; };
    E.h = go(E.h, T.h); E.q = go(E.q, T.q); E.p = go(E.p, T.p); const r = rest; rest = 0;
    E.c = E.c.map((v, i) => go(v, T.c[i])); running = r > .0004 || rest > .3;
    if (!running) { E.h = T.h; E.q = T.q; E.p = T.p; E.c = T.c; }
    draw(); if (running) requestAnimationFrame(glide);
  };
  const wake = () => { if (!running) { running = true; prevT = performance.now(); requestAnimationFrame(glide); } };
  const heroCopy = $('.hero-copy');
  const tabbar = $('.tabbar'), photos = $$('.film, .case-img, .about-photo');
  const keep = $('.keep'); let rest = 0;
  let step = -1, queued = false, lastY = scrollY, curSec = null;
  const setStep = n => {
    if (n === step) return; step = n; root.dataset.step = n; disc.dataset.step = n;
    panels.forEach((p, i) => { p.classList.toggle('is-on', i === n); p.inert = i !== n; });
    counts.forEach((c, i) => c.classList.toggle('on', i === n));

  };
  const onScroll = () => {
    queued = false;
    const y = scrollY, vh = innerHeight;
    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > vh * .6); lastY = y; }
    root.classList.toggle('scrolled', y > 40);
    // the chapters lie pinned under the hero from the very top, so nothing slides in with an edge: the hero lifts away and
    // the first chapter fades in where it will stay. Measured against the pinned panel (100svh), not innerHeight, which moves with the iOS toolbar
    const r = disc.getBoundingClientRect(), hh = heroEl.offsetHeight, span = r.height - sticky.offsetHeight - hh;
    const p = Math.min(.999, c01((-r.top - hh) / span));
    // pacing, in screens of scroll: strategy 3, content 5.4, then build 6.8, most of it with the phone open.
    // scene.js uses the same numbers, so change both together.
    const d = p * 15.2, cq = d < 3 ? d / 3 : d < 8.4 ? 1 + (d - 3) / 5.4 : d < 9 ? 2 + (d - 8.4) / 3 : Math.min(2.999, 2.2 + (d - 9) / 6.2 * .8);
    T.h = c01(-r.top / hh); T.q = cq; T.p = p; near = r.bottom > -vh;
    root.classList.toggle('in-chapters', r.bottom > vh * 1.02); // from the top of the page until the last chapter lets go
    const keepOn = T.h > .97 && r.bottom > vh * 1.02; keep.classList.toggle('on', keepOn); keep.inert = !keepOn;
    setStep(Math.floor(cq)); window.__lp = cq - Math.floor(cq); panels[0].inert = step !== 0 || T.h < .6;
    chips.forEach(c => c.classList.toggle('on', +c.dataset.s === step && (reduced || (window.__lp > +c.dataset.at && window.__lp < .94))));
    if (!reduced) {
      orbs.forEach((o, i) => o.style.transform = `translate3d(0,${(-y * [.12, .2, .07][i]).toFixed(1)}px,0)`);
      plx.forEach(el => { const b = el.getBoundingClientRect(); if (b.bottom < -80 || b.top > vh + 80) return; el.firstElementChild.style.translate = `0 ${(((b.top + b.height / 2) - vh / 2) * -.07).toFixed(1)}px`; });
    }
    T.c = tint(vh); wake();
    // like iPhone glass, the tab bar flips to light text while it is over a photo or film
    if (tabbar && !root.classList.contains('in-chapters')) { const m = vh - 44; tabbar.classList.toggle('over-photo', photos.some(el => { const b = el.getBoundingClientRect(); return b.top < m && b.bottom > m && b.right > innerWidth * .3 && b.left < innerWidth * .7; })); }
    let cur = null; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < vh * .45) cur = secIds[i]; });
    if (cur !== curSec) { curSec = cur; setLens(cur); }
  };
  /* "keep scrolling" also works as a button: it moves on to the next chapter, then to the work */
  $('.keep').addEventListener('click', () => {
    const hh = heroEl.offsetHeight, span = disc.offsetHeight - sticky.offsetHeight - hh, top = disc.getBoundingClientRect().top + scrollY + hh;
    const y = step < 2 ? top + span * [3.9, 9.6][step] / 15.2 : top - hh + disc.offsetHeight - 30;
    lenis ? lenis.scrollTo(y, { duration: 2 }) : scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' });
  });
  // it steps back while the page is moving and comes forward again once the visitor pauses
  addEventListener('scroll', () => { keep.classList.add('moving'); clearTimeout(rest); rest = setTimeout(() => keep.classList.remove('moving'), 220); }, { passive: true });
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { onScroll(); setLens(curSec); }); onScroll();

  /* dark mode: the new look opens as a circle from the button that was pressed */
  const modes = $$('.mode'), meta = $('meta[name=theme-color]');
  const syncMode = () => { const d = root.dataset.mode === 'dark'; modes.forEach(b => b.setAttribute('aria-checked', d)); meta.content = d ? '#0A1120' : '#FFFFFF'; };
  const setMode = dark => {
    if (dark) root.dataset.mode = 'dark'; else delete root.dataset.mode;
    PAL = dark ? NIGHT : DAY; syncMode(); try { localStorage.setItem('zainel-mode', dark ? 'dark' : 'light'); } catch (e) {}
    onScroll(); Object.assign(E, T); draw(); dispatchEvent(new Event('modechange'));
  };
  modes.forEach(b => b.addEventListener('click', () => {
    const dark = root.dataset.mode !== 'dark', r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (reduced || !document.startViewTransition) { root.classList.add('theming'); setMode(dark); setTimeout(() => root.classList.remove('theming'), 500); return; }
    const t = document.startViewTransition(() => setMode(dark)), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    t.ready.then(() => root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.65,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  }));
  syncMode();

  /* bars grow once seen */
  const barsEl = $('#bars');
  if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { barsEl.classList.add('in'); o.disconnect(); } }), { threshold: .35 }).observe(barsEl);
  else barsEl.classList.add('in');

  /* film cards: a silent preview plays on hover (desktop) or when centred (touch) */
  const films = $$('.film');
  const preview = (card, on) => {
    let v = card._v;
    if (on) {
      if (!v) { v = card._v = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = `assets/video/preview-${card.dataset.video}.mp4`; v.className = 'film-prev'; card.insertBefore(v, card.children[1]); v.addEventListener('playing', () => card.classList.add('live')); }
      v.play().catch(() => {});
    } else if (v) { v.pause(); card.classList.remove('live'); }
  };
  if (!reduced) {
    if (fine) films.forEach(c => { c.addEventListener('pointerenter', () => preview(c, true)); c.addEventListener('pointerleave', () => preview(c, false)); });
  }

  /* dialog: case studies, and films in the site's own player */
  const dlg = $('#dlg'), body = $('#dlg-body'), title = $('#dlg-title'), label = $('#dlg-label');
  const cases = {
    ecom: { title: 'E-Commerce Revenue Growth Campaign', body: `
      <p><strong>Role:</strong> Performance Marketing &amp; Growth Strategy</p>
      <p>This campaign focused on scaling an online commerce operation using data-driven optimization across traffic, conversion and retention levers.</p>
      <h4>Results</h4>
      <ul><li>Revenue increased from <strong>RM488,555 → RM606,049</strong> month-over-month</li><li>Orders grew from <strong>14,798 → 17,779</strong></li><li>Visitor traffic increased while maintaining a stable conversion rate</li><li>Improved marketing efficiency despite higher volume</li></ul>
      <h4>Strategy applied</h4>
      <ul><li>Conversion funnel analysis</li><li>Audience targeting refinement</li><li>Creative testing (A/B)</li><li>Traffic quality optimization</li><li>Offer positioning adjustments</li></ul>
      <h4>Original dashboards</h4>
      <img src="assets/img/dash-before.webp" alt="Sales dashboard before: RM488,555.05 sales, 14,798 orders" width="1080" height="423">
      <img src="assets/img/dash-after.webp" alt="Sales dashboard after: RM606,049.01 sales, 17,779 orders" width="1080" height="425">` },
    blitz: { title: 'Integrated Brand Expansion', body: `
      <p><strong>Role:</strong> Senior Marketing Coordinator &amp; Strategist</p>
      <p>At Blitz Sdn Bhd, I led the development of integrated marketing strategies that significantly increased brand visibility.</p>
      <ul><li>Directed content creation for product launches.</li><li>Established strategic partnerships to drive revenue.</li><li>Used data insights to improve campaign ROI.</li></ul>` },
    performance: { title: 'Performance Marketing Optimization', body: `
      <p><strong>Role:</strong> Performance Analyst</p>
      <p>Working remotely for JT Jaya, I focused on high-level data analysis to optimize ad spend.</p>
      <ul><li>Conducted A/B testing on creatives and landing pages.</li><li>Tracked LTV and CAC to ensure sustainable growth.</li><li>Attribution modeling for multi-channel budgeting.</li></ul>` },
    media: { title: 'Constituency & Public Service Management', body: `
      <p><strong>Role:</strong> Executive Officer (Pegawai Eksekutif)</p>
      <p><strong>Organisation:</strong> Pejabat Parlimen Batang Sadong, Apr 2026 – Dec 2026</p>
      <p>Implemented a data-driven framework to prevent welfare fund misallocation across three DUN constituencies.</p>
      <ul><li>Saved 35% of community allocation from leakages.</li></ul>` }
  };
  const videos = { blanco: ['Blanco', 'Commercial film'], 'golden-jaguar': ['Golden Jaguar', 'Commercial film'], igoodco: ['iGoodCo', 'Commercial film'] };
  let opener;
  const open = (t, l, el, cls) => { opener = el; title.textContent = t; label.textContent = l; dlg.className = cls || ''; dlg.showModal(); dlg.scrollTop = 0; lock(true); };
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-case]'), v = e.target.closest('[data-video]');
    if (c && cases[c.dataset.case]) { const d = cases[c.dataset.case]; body.innerHTML = d.body; open(d.title, 'Case study', c); }
    else if (v && videos[v.dataset.video]) {
      const k = v.dataset.video, vid = document.createElement('video');
      vid.src = `assets/video/${k}.mp4`; vid.poster = `assets/img/poster-${k}.webp`; vid.controls = true; vid.autoplay = true; vid.playsInline = true; vid.preload = 'auto';
      body.replaceChildren(vid); open(videos[k][0], videos[k][1], v, 'is-video');
    }
  });
  $('.dlg-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { const v = $('video', body); if (v) v.pause(); setTimeout(() => { if (!dlg.open) body.replaceChildren(); }, 420); lock(false); opener && opener.focus({ preventScroll: true }); });

  /* playground */
  const int = new Intl.NumberFormat('en-MY', { maximumFractionDigits: 0 }), rm = n => 'RM' + int.format(n);
  const lab = () => {
    const t = +$('#traffic').value, c = +$('#conversion').value, a = +$('#aov').value, o = t * c / 100;
    $('#traffic-value').textContent = int.format(t); $('#conversion-value').textContent = c.toFixed(1) + '%'; $('#aov-value').textContent = rm(a);
    $('#lab-revenue').textContent = rm(o * a); $('#lab-orders').textContent = int.format(o);
  };
  ['traffic', 'conversion', 'aov'].forEach(id => $('#' + id).addEventListener('input', lab));
  $('#lab-reset').addEventListener('click', () => { $('#traffic').value = 20000; $('#conversion').value = 2; $('#aov').value = 80; lab(); });
  lab();
})();
