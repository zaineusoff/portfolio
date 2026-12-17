import Lenis from 'lenis';
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* smooth wheel scrolling on desktop; touch keeps native momentum */
  let lenis = null;
  if (fine && !reduced) {
    lenis = new Lenis({ lerp: .11, wheelMultiplier: 1, smoothWheel: true });
    root.classList.add('lenis-on');
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]'); if (!a) return;
      const el = document.querySelector(a.getAttribute('href')); if (!el) return;
      e.preventDefault(); lenis.scrollTo(el, { offset: a.hash === '#top' ? 0 : -40, duration: 1.3 });
    });
  }
  const lock = on => { document.body.classList.toggle('locked', on); if (lenis) on ? lenis.stop() : lenis.start(); };

  /* sections rise in as they enter */
  const rv = $$('.sec-head>*, .case-main>*, .cases li, .reel>*, .film-list li, .lab-grid>*, .about-photo, .about-copy>*, .xp-list li, .two>div, .contact-copy>*');
  rv.forEach(el => { el.classList.add('rv'); el.style.setProperty('--i', [...el.parentNode.children].indexOf(el) % 6); });
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* glass: a highlight that follows the pointer */
  if (fine) document.addEventListener('pointermove', e => {
    const gEl = e.target.closest && e.target.closest('.glass'); if (!gEl) return;
    const r = gEl.getBoundingClientRect(); gEl.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%'); gEl.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
  }, { passive: true });

  /* menu */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const setMenu = open => {
    menu.hidden = !open; menuBtn.setAttribute('aria-expanded', open); menuBtn.textContent = open ? 'Close' : 'Menu';
    lock(open);
  };
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width:901px)').addEventListener('change', () => setMenu(false));

  /* disciplines: scroll position picks the panel */
  const disc = $('#disciplines'), panels = $$('.panel'), counts = $$('.disc-count li');
  const words = $$('.disc-word'), chips = $$('.chip'), rail = $('.disc-rail i'), orbs = $$('.orbs i');
  let step = -1;
  const setStep = n => {
    if (n === step) return; step = n; root.dataset.step = n; disc.dataset.step = n;
    panels.forEach((p, i) => { p.classList.toggle('is-on', i === n); p.inert = i !== n; });
    chips.forEach(c => c.classList.toggle('on', +c.dataset.s === n));
    counts.forEach((c, i) => c.classList.toggle('on', i === n));
  };
  /* nav: current section */
  const links = $$('.nav-links a'), secs = links.map(a => $(a.hash));
  const nav = $('#nav'); let queued = false, lastY = scrollY;
  const onScroll = () => {
    queued = false;
    const y = scrollY; if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > innerHeight * .6 && menu.hidden); lastY = y; }
    const r = disc.getBoundingClientRect(), span = r.height - innerHeight;
    const p = span > 0 ? Math.min(.999, Math.max(0, -r.top / span)) : 0;
    setStep(Math.floor(p * 3));
    window.__lp = p * 3 - Math.floor(p * 3);
    if (r.bottom > 0 && r.top < innerHeight) {
      words.forEach((w, i) => w.style.transform = `translate3d(${(i % 2 ? -42 + p * 30 : -p * 30).toFixed(2)}%,0,0)`);
      if (rail) rail.style.transform = `scaleX(${p.toFixed(3)})`;
      if (!reduced) chips.forEach(c => c.style.translate = `0 ${((.5 - window.__lp) * 90 * (+c.dataset.d || 1)).toFixed(1)}px`);
    }
    if (!reduced) orbs.forEach((o, i) => o.style.transform = `translate3d(0,${(-y * [.12, .2, .07][i]).toFixed(1)}px,0)`);
    let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
    links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* bars grow once seen */
  const bars = $('#bars');
  if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { bars.classList.add('in'); o.disconnect(); } }), { threshold: .35 }).observe(bars);
  else bars.classList.add('in');

  /* case list: photo follows the pointer */
  const peek = $('#peek'), peekImg = $('img', peek);
  if (matchMedia('(hover:hover)').matches) {
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
    const tick = () => {
      x += (tx - x) * .14; y += (ty - y) * .14;
      peek.style.setProperty('--x', x + 'px'); peek.style.setProperty('--y', y + 'px');
      raf = on || Math.abs(tx - x) > .5 ? requestAnimationFrame(tick) : 0;
    };
    $$('#cases button').forEach(b => {
      b.addEventListener('pointerenter', e => {
        peekImg.src = b.dataset.img; on = true; peek.classList.add('on');
        if (!raf) { x = e.clientX + 28; y = e.clientY - 120; raf = requestAnimationFrame(tick); }
      });
      b.addEventListener('pointermove', e => { tx = Math.min(e.clientX + 28, innerWidth - peek.offsetWidth - 16); ty = e.clientY - peek.offsetHeight * .45; });
      b.addEventListener('pointerleave', () => { on = false; peek.classList.remove('on'); });
    });
  }

  /* dialog: case studies and films */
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
  const videos = {
    youtube: { title: 'Social-first reel', file: 'reel', label: 'Reel', embed: 'https://www.youtube-nocookie.com/embed/a2gbUd_HnYs?autoplay=1&playsinline=1&rel=0' },
    '1162882459': { title: 'Blanco', file: 'blanco' }, '1162882510': { title: 'Golden Jaguar', file: 'golden-jaguar' }, '1162882621': { title: 'iGoodCo', file: 'igoodco' }
  };
  let opener;
  const open = (t, l, el, cls) => { opener = el; title.textContent = t; label.textContent = l; dlg.className = cls || ''; dlg.showModal(); dlg.scrollTop = 0; lock(true); };
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-case]'), v = e.target.closest('[data-video]');
    if (c && cases[c.dataset.case]) { const d = cases[c.dataset.case]; body.innerHTML = d.body; open(d.title, 'Case study', c); }
    else if (v) {
      const k = v.dataset.video, d = videos[k]; if (!d) return;
      // plays the file hosted with the site; only if that file is missing does it fall back to the embed
      const vid = document.createElement('video');
      vid.src = `assets/video/${d.file}.mp4`; vid.controls = true; vid.autoplay = true; vid.playsInline = true; vid.preload = 'auto';
      vid.addEventListener('error', () => {
        const f = document.createElement('iframe');
        f.src = d.embed || `https://player.vimeo.com/video/${k}?autoplay=1&playsinline=1`; f.title = d.title;
        f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true; vid.replaceWith(f);
      }, { once: true });
      body.replaceChildren(vid); open(d.title, d.label || 'Commercial film', v, 'is-video');
    }
  });
  $('.dlg-x').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { body.replaceChildren(); lock(false); opener && opener.focus({ preventScroll: true }); });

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
