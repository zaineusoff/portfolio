// Seven photo prints in one WebGL scene. They are laid out against three DOM "stages"
// (hero, disciplines, contact), sprung toward their slots, and can be dragged, thrown and flipped.
import * as THREE from './vendor/three.module.min.js';

const root = document.documentElement;
const canvas = document.getElementById('gl');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none)').matches;
const D = Math.PI / 180;

const PRINTS = [
  { id: 'strategy', ar: 1, label: 'Strategy workshop' },
  { id: 'onset', ar: 4 / 3, label: 'On set' },
  { id: 'workstation', ar: 3 / 4, label: 'At the desk' },
  { id: 'portrait-dark', ar: 933 / 1400, label: 'Portrait' },
  { id: 'workshop', ar: 4 / 3, label: 'Brand awareness workshop' },
  { id: 'batang-sadong', ar: 1, label: 'Batang Sadong' },
  { id: 'portrait-concrete', ar: 853 / 1280, label: 'Portrait' },
];
// slot = [x, y, z, rotZ°, size]; x and y are fractions of half the stage
const HERO_WIDE = [[-.02, .34, .6, -5, 1], [.56, .66, -.8, 7, .84], [-.56, -.2, .2, 6, .8], [.5, .0, 1, 4, 1.04], [-.6, .66, -1.4, -8, .78], [.06, -.52, -.5, -4, .7], [.86, -.56, -1.2, 9, .7]];
const HERO_TALL = [[-.4, .3, .5, -6, 1.2], [.4, .74, -.8, 8, 1], [-.52, -.52, .2, 5, .95], [.42, -.02, 1, 5, 1.25], [-.42, .86, -1.4, -7, .85], [.08, -.8, -.5, -4, .85], [.78, -.66, -1.2, 9, .8]];
const END = [[-.3, .3, .2, -12, .95], [.36, .42, 0, 9, .9], [.32, -.32, .4, -6, .9], [-.04, -.04, .8, 4, 1.05], [-.46, -.42, -.3, 15, .85], [.58, -.04, -.5, -18, .8], [-.62, .06, -.7, 7, .8]];

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { renderer = null; }

if (renderer) init();

async function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
  camera.position.z = 12;
  scene.add(new THREE.AmbientLight(0xffffff, 2.45));
  const key = new THREE.DirectionalLight(0xfff4e6, 1.1); key.position.set(-3, 4, 7); scene.add(key);

  let cw = 1, ch = 1, W = 1, H = 1;
  const resize = () => {
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix();
    H = 2 * camera.position.z * Math.tan(camera.fov * D / 2); W = H * camera.aspect;
  };
  resize(); addEventListener('resize', resize);

  /* textures */
  try { await Promise.all([document.fonts.load('800 40px Archivo'), document.fonts.load('500 20px "JB Mono"')]); } catch (e) {}
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const BORDER = .045;
  const front = (img, w, h) => {
    const L = coarse ? 768 : 1024, c = document.createElement('canvas'); c.width = Math.round(L * w); c.height = Math.round(L * h);
    const g = c.getContext('2d'), b = BORDER * L; g.fillStyle = '#FBFAF6'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, b, b, c.width - 2 * b, c.height - 2 * b); return tex(c);
  };
  const back = (p, i, w, h) => {
    const L = 640, c = document.createElement('canvas'); c.width = Math.round(L * w); c.height = Math.round(L * h);
    const g = c.getContext('2d'), m = 44; g.fillStyle = '#F4F1E9'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#E8401C'; g.fillRect(m, m, 22, 22);
    g.fillStyle = '#0E0E0C'; g.textBaseline = 'alphabetic';
    g.font = '500 20px "JB Mono", monospace'; g.textAlign = 'right'; g.fillText(`0${i + 1} / 07`, c.width - m, m + 19);
    g.textAlign = 'left'; g.font = '800 64px Archivo, sans-serif';
    const words = p.label.toUpperCase().split(' '); let y = c.height - m - 46 - (words.length - 1) * 60;
    words.forEach(wd => { g.fillText(wd, m - 3, y); y += 60; });
    g.font = '500 18px "JB Mono", monospace'; g.fillStyle = '#6A675F'; g.fillText('ZAIN.EL — PORTFOLIO 2026', m, c.height - m);
    return tex(c);
  };
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  { const g = sc.getContext('2d'); g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(26, 26, 76, 76); }
  const shadowTex = new THREE.CanvasTexture(sc);
  const edge = new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: .9 });

  let images;
  try { images = await Promise.all(PRINTS.map(p => loadImg(`assets/img/${p.id}.webp`))); } catch (e) { return; }

  const cards = PRINTS.map((p, i) => {
    const w = p.ar >= 1 ? 1 : p.ar, h = p.ar >= 1 ? 1 / p.ar : 1;
    const mat = t => new THREE.MeshStandardMaterial({ map: t, roughness: .62, metalness: 0 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, .012), [edge, edge, edge, edge, mat(front(images[i], w, h)), mat(back(p, i, w, h))]);
    mesh.userData.i = i; mesh.visible = false; scene.add(mesh);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: .3, depthWrite: false }));
    shadow.visible = false; scene.add(shadow);
    return { i, w, h, mesh, shadow, p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), r: new THREE.Vector3((Math.random() - .5), (Math.random() - .5) * 2, (Math.random() - .5)), rv: new THREE.Vector3(), s: 1, sv: 0, flip: 0, born: false, k: 60 + (i * 37 % 7) * 6 };
  });

  /* stages */
  const stages = [...document.querySelectorAll('[data-stage]')].map(el => ({ el, name: el.dataset.stage, x: 0, y: 0, w: 1, h: 1, vis: 0, near: false }));
  let active = null;
  const origin = new THREE.Vector2();
  const measure = () => {
    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      s.w = r.width / cw * W; s.h = r.height / ch * H;
      s.x = ((r.left + r.width / 2) / cw - .5) * W; s.y = -((r.top + r.height / 2) / ch - .5) * H;
      s.vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * r.width;
      s.near = r.bottom > -innerHeight * .7 && r.top < innerHeight * 1.7;
    }
    let best = active;
    for (const s of stages) if (s.vis > (best ? best.vis * (best === active ? 1.2 : 1) : 0)) best = s;
    if (best !== active) {
      const from = active; active = best;
      for (const c of cards) {
        if (!from) continue;
        let wx = c.p.x + origin.x, wy = c.p.y + origin.y;
        if (Math.abs(wy) > H * .75) { wy = Math.sign(wy || 1) * (H * .62 + c.i * .12); c.v.set(0, 0, 0); }
        c.p.x = wx - active.x; c.p.y = wy - active.y;
      }
    }
    if (active) origin.set(active.x, active.y);
  };

  const slot = (c, t, out) => {
    const s = active, U = Math.min(s.w * .3, s.h * .5);
    if (s.name === 'disc') {
      const step = +root.dataset.step || 0, on = [0, 1, 2][step];
      if (c.i === on) {
        const k = Math.min(s.w * .66 / c.w, s.h * .66 / c.h);
        out.x = 0; out.y = s.h * .01; out.z = 1.3; out.rz = [-3, 2.5, -2][step] * D; out.s = k;
      } else {
        const order = [0, 1, 2, 3, 4, 5, 6].filter(n => n !== on), k = order.indexOf(c.i), f = k / 5 - .5;
        out.x = f * s.w * .92; out.y = (k % 2 ? .36 : -.37) * s.h + Math.sin(k * 2.1) * s.h * .05;
        out.z = -1.2 - k * .3; out.rz = (f * 26 + (k % 2 ? 5 : -5)) * D; out.s = U * .62;
      }
    } else {
      const L = s.name === 'end' ? END : (s.w > s.h * 1.05 ? HERO_WIDE : HERO_TALL), a = L[c.i];
      out.x = a[0] * s.w / 2; out.y = a[1] * s.h / 2; out.z = a[2]; out.rz = a[3] * D; out.s = U * a[4] * (s.name === 'end' ? 1.38 : 1);
    }
    if (!reduced) { out.y += Math.sin(t * .55 + c.i * 1.7) * .045; out.rz += Math.sin(t * .4 + c.i * 2.3) * .018; }
  };

  /* pointer */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptr = { x: 0, y: 0, wx: 0, wy: 0, in: false };
  let hover = null, drag = null, eatClick = false;
  const setPtr = e => { ptr.x = e.clientX / cw * 2 - 1; ptr.y = -(e.clientY / ch * 2 - 1); ptr.wx = ptr.x * W / 2; ptr.wy = ptr.y * H / 2; ptr.in = true; };
  const pick = () => { ndc.set(ptr.x, ptr.y); ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(cards.map(c => c.mesh), false)[0]; return h ? cards[h.object.userData.i] : null; };
  const blocked = e => !active || e.target.closest('.nav,.menu,dialog,.films') || document.body.classList.contains('locked');
  addEventListener('pointermove', e => {
    setPtr(e);
    if (drag && e.pointerId === drag.id) {
      const now = performance.now(), dt = Math.max(8, now - drag.t);
      drag.vx = (ptr.wx - drag.lx) / dt * 1000; drag.vy = (ptr.wy - drag.ly) / dt * 1000; drag.lx = ptr.wx; drag.ly = ptr.wy; drag.t = now;
      drag.moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) drag.far = true;
    }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.button || blocked(e)) return;
    setPtr(e); const c = pick(); if (!c) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    const depth = 1 - (c.mesh.position.z) / camera.position.z; // pointer plane → card plane
    drag = { c, id: e.pointerId, ox: c.p.x - (ptr.wx * depth - origin.x), oy: c.p.y - (ptr.wy * depth - origin.y), depth, lx: ptr.wx, ly: ptr.wy, vx: 0, vy: 0, t: performance.now(), t0: performance.now(), sx: e.clientX, sy: e.clientY, far: false, moved: 0 };
    eatClick = true; root.classList.add('grabbing');
  }, { passive: false });
  const release = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const c = drag.c, quick = performance.now() - drag.t0 < 400;
    if (!cancelled) {
      if (!drag.far && quick) { c.flip ^= 1; c.rv.y += c.flip ? 6 : -6; }
      else { c.v.x += drag.vx * .35; c.v.y += drag.vy * .35; if (Math.abs(drag.vx) > 7) { c.flip ^= 1; } c.rv.z += -drag.vx * .12; }
    }
    drag = null; root.classList.remove('grabbing'); setTimeout(() => eatClick = false, 0);
  };
  addEventListener('pointerup', e => release(e, false));
  addEventListener('pointercancel', e => release(e, true));
  addEventListener('click', e => { if (eatClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerleave', () => ptr.in = false);

  /* loop */
  let last = performance.now(), sy = scrollY, sv = 0, t0 = last, shown = false, wasNear = true;
  const out = { x: 0, y: 0, z: 0, rz: 0, s: 1 };
  const spring = (x, v, target, k, c, dt) => v + ((target - x) * k - v * c) * dt;
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000); last = now;
    if (document.hidden) return;
    measure();
    const near = active && active.near;
    if (!near) { if (wasNear) { renderer.clear(); wasNear = false; } return; }
    wasNear = true;
    const t = (now - t0) / 1000;
    sv += ((scrollY - sy) / Math.max(dt, .001) - sv) * .2; sy = scrollY;
    const lean = reduced ? 0 : Math.max(-.4, Math.min(.4, sv * .00022));

    if (!coarse && !drag) { const h = ptr.in && !document.body.classList.contains('locked') ? pick() : null; if (h !== hover) { hover = h; document.body.classList.toggle('can-grab', !!h); } }

    for (const c of cards) {
      if (!c.born) { if (t < .25 + c.i * .08) continue; c.born = true; c.mesh.visible = c.shadow.visible = true; c.p.set((c.i - 3) * .5, -H * .75 - active.y, 0); }
      slot(c, t, out);
      let tx = out.x, ty = out.y, tz = out.z, rx = lean, ry = c.flip * Math.PI, rz = out.rz, ts = out.s, k = c.k, damp = 13;
      if (!coarse && ptr.in && !reduced) { tx += ptr.x * (tz + 1.5) * .07; ty += ptr.y * (tz + 1.5) * .05; }
      if (drag && drag.c === c) {
        tx = ptr.wx * drag.depth - origin.x + drag.ox; ty = ptr.wy * drag.depth - origin.y + drag.oy; tz = Math.max(tz, 1.6) + .5; ts *= 1.06; k = 260; damp = 24;
        ry += Math.max(-.7, Math.min(.7, drag.vx * .05)); rx += Math.max(-.6, Math.min(.6, -drag.vy * .05)); rz *= .3;
        drag.vx *= .9; drag.vy *= .9;
      } else if (hover === c) {
        const dx = (ptr.wx - c.mesh.position.x) / (c.w * c.s), dy = (ptr.wy - c.mesh.position.y) / (c.h * c.s);
        tz += .55; ts *= 1.05; ry += dx * .5; rx -= dy * .5;
      }
      c.v.x = spring(c.p.x, c.v.x, tx, k, damp, dt); c.v.y = spring(c.p.y, c.v.y, ty, k, damp, dt); c.v.z = spring(c.p.z, c.v.z, tz, k, damp, dt);
      c.p.addScaledVector(c.v, dt);
      c.rv.x = spring(c.r.x, c.rv.x, rx, 70, 12, dt); c.rv.y = spring(c.r.y, c.rv.y, ry, 46, 9.5, dt); c.rv.z = spring(c.r.z, c.rv.z, rz, 70, 12, dt);
      c.r.addScaledVector(c.rv, dt);
      c.sv = spring(c.s, c.sv, ts, 90, 15, dt); c.s += c.sv * dt;
      const m = c.mesh; m.position.set(c.p.x + origin.x, c.p.y + origin.y, c.p.z); m.rotation.set(c.r.x, c.r.y, c.r.z); m.scale.setScalar(c.s);
      const lift = .1 + Math.max(0, c.p.z + 1.6) * .06, sh = c.shadow;
      sh.position.set(m.position.x + lift * .7, m.position.y - lift, c.p.z - .35); sh.rotation.z = c.r.z;
      sh.scale.set(c.s * Math.max(.08, Math.abs(Math.cos(c.r.y))), c.s * Math.max(.08, Math.abs(Math.cos(c.r.x))), 1);
      sh.material.opacity = .3 - Math.min(.14, Math.max(0, c.p.z) * .05);
    }
    renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add('gl'); }
  };
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => root.classList.add('gl'));
}
