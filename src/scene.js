// One 3D phone that follows the page: it sits in the hero, turns and changes screen and colour
// for each discipline, opens into layers for "Build", and lands beside the contact details.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement, canvas = document.getElementById('gl');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none)').matches;
const ON = '#1E2D3D', W0 = '#FFFFFF'; // type on coloured buttons, type on photos: the same day and night
const DAY = { HOT: '#A8D3F5', SUN: '#FFE694', DEEP: '#2D6DA3', INK: '#1E2D3D', PAPER: '#FFFFFF', GREY: '#5B6F83', CODE: '#F4F9FE', NOTE: '#FFF0B3', RULE: 'rgba(30,45,61,.14)', DOT3: '#D3E0EC', FADE: '255,255,255', TALK: '#A8D3F5' };
const NIGHT = { HOT: '#8CC4F2', SUN: '#E9C67C', DEEP: '#8CC4F2', INK: '#EDF3FA', PAPER: '#0A0E16', GREY: '#93A5B9', CODE: '#0A0E16', NOTE: '#2B2314', RULE: 'rgba(200,225,250,.18)', DOT3: '#34475C', FADE: '10,14,22', TALK: '#16324F' };
let night = document.documentElement.dataset.mode === 'dark', { HOT, SUN, DEEP, INK, PAPER, GREY, CODE, NOTE, RULE, DOT3, FADE, TALK } = night ? NIGHT : DAY;
const PW = 1.5, PH = 3.1, R = .26, TAU = Math.PI * 2;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }
if (renderer) init(); else window.__sceneReady = true;

function rr(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function flat(w, h, r) {
  const g = new THREE.ShapeGeometry(rr(w, h, r), 20), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}

async function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
  camera.position.z = 12;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa8d3f5, 1.6); rim.position.set(5, -2, -4); scene.add(rim);

  let cw = 0, ch = 0, W = 1, H = 1;
  const resize = () => {
    // iOS fires resize every time the browser toolbar slides in or out. The canvas (100lvh) has not changed then,
    // and re-allocating the drawing buffer mid-scroll is what made the page hitch.
    const w = canvas.clientWidth, h = canvas.clientHeight; if (w === cw && h === ch) return;
    cw = w; ch = h; renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch; camera.updateProjectionMatrix();
    H = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360); W = H * camera.aspect;
  };
  resize(); addEventListener('resize', resize);

  try { await Promise.all([document.fonts.load('800 40px Archivo'), document.fonts.load('500 20px "JB Mono"')]); } catch (e) {}
  const load = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  const [imgPortrait, imgOnset] = await Promise.all([load('assets/img/portrait-dark.webp'), load('assets/img/onset.webp')]);

  const vid = document.createElement('video'); vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto'; vid.src = 'assets/video/preview-blanco.mp4';

  /* ---------- phone ---------- */
  const phone = new THREE.Group(); phone.visible = false; scene.add(phone);
  const bodyGeo = new THREE.ExtrudeGeometry(rr(PW - .06, PH - .06, R - .03), { depth: .1, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 6, curveSegments: 24 });
  bodyGeo.center();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf3f8fd, metalness: .08, roughness: .36, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: 1.25 });
  phone.add(new THREE.Mesh(bodyGeo, bodyMat));
  const FZ = .086;
  const dark = new THREE.MeshStandardMaterial({ color: 0x050506, metalness: .6, roughness: .12 });
  // back: camera island, lenses, brand dot, side key
  const island = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(.62, .62, .17), { depth: .02, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 14 }), bodyMat);
  island.rotation.y = Math.PI; island.position.set(-PW / 2 + .47, PH / 2 - .47, -FZ); phone.add(island);
  for (const [dx, dy] of [[-.13, .13], [.13, .13], [-.13, -.13]]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(.105, .105, .04, 36), dark); lens.rotation.x = Math.PI / 2;
    lens.position.set(island.position.x + dx, island.position.y + dy, -FZ - .04); phone.add(lens);
  }
  const dot = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({ color: HOT, toneMapped: false }));
  dot.rotation.y = Math.PI; dot.position.set(0, -.2, -FZ - .001); phone.add(dot);
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(PW, PH, .24), new THREE.MeshBasicMaterial({ visible: false })); phone.add(proxy);
  const keyBtn = new THREE.Mesh(new THREE.BoxGeometry(.025, .36, .05), bodyMat); keyBtn.position.set(PW / 2 - .012, .55, 0); phone.add(keyBtn);

  // front layers
  const SW = 640, SH = Math.round(SW * (PH - .16) / (PW - .16));
  const K = .8, scr = document.createElement('canvas'); scr.width = Math.round(SW * K); scr.height = Math.round(SH * K); const g = scr.getContext('2d');
  const scrTex = new THREE.CanvasTexture(scr); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const screenG = new THREE.Group(); phone.add(screenG);
  const bezel = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshBasicMaterial({ color: 0x1e2d3d })); bezel.position.z = FZ; screenG.add(bezel);
  const display = new THREE.Mesh(flat(PW - .16, PH - .16, R - .08), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })); display.position.z = FZ + .002; screenG.add(display);
  const glass = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .06, envMapIntensity: .7, transparent: true, opacity: .035, depthWrite: false }));
  glass.position.z = FZ + .004; phone.add(glass);
  const glassEdge = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshBasicMaterial({ color: 0xa8d3f5, transparent: true, opacity: 0, depthWrite: false }));
  glass.add(glassEdge);

  // the front glass as a real sheet: clear body, bright polished rim and two soft reflections. Only seen when the phone opens
  const sheet = new THREE.Group(); sheet.visible = false; phone.add(sheet);
  const sheetG = new THREE.ExtrudeGeometry(rr(PW - .05, PH - .05, R - .025), { depth: .025, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 4, curveSegments: 24 });
  const sheetM = new THREE.MeshPhysicalMaterial({ color: 0xcfe9fc, metalness: 0, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6, transparent: true, opacity: 0, depthWrite: false });
  sheet.add(new THREE.Mesh(sheetG, sheetM));
  const rimS = rr(PW - .03, PH - .03, R - .015); rimS.holes.push(rr(PW - .085, PH - .085, R - .04));
  const rimM = new THREE.MeshBasicMaterial({ color: 0x5fb0ea, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const rimBack = new THREE.Mesh(new THREE.ShapeGeometry(rimS, 24), rimM); rimBack.position.z = -.013; sheet.add(rimBack);
  const rimW = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const rimFront = new THREE.Mesh(rimBack.geometry, rimW); rimFront.position.z = .039; sheet.add(rimFront);
  const gcv = document.createElement('canvas'); gcv.width = 320; gcv.height = 660;
  { const x = gcv.getContext('2d'), band = (a, b, o) => { x.fillStyle = `rgba(255,255,255,${o})`; x.beginPath(); x.moveTo(a, 0); x.lineTo(b, 0); x.lineTo(b - 330, 660); x.lineTo(a - 330, 660); x.fill(); }; band(210, 350, .6); band(385, 420, .5); }
  const glareM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gcv), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const glare = new THREE.Mesh(flat(PW - .07, PH - .07, R - .03), glareM); glare.position.z = .041; sheet.add(glare);

  // wireframe layer, only seen when the phone opens
  const wc = document.createElement('canvas'); wc.width = SW; wc.height = SH;
  const drawWire = () => { const w = wc.getContext('2d'); w.clearRect(0, 0, SW, SH); w.strokeStyle = DEEP; w.lineWidth = 5; w.fillStyle = 'rgba(168,211,245,.35)';
    const box = (x, y, bw, bh) => { w.beginPath(); w.roundRect(x, y, bw, bh, 18); w.fill(); w.stroke(); };
    box(40, 60, 560, 90); box(40, 190, 560, 420); w.beginPath(); w.moveTo(40, 190); w.lineTo(600, 610); w.moveTo(600, 190); w.lineTo(40, 610); w.stroke();
    box(40, 650, 270, 250); box(330, 650, 270, 250); box(40, 940, 560, 70); box(40, 1040, 560, 70); box(40, 1140, 360, 70); box(40, SH - 150, 560, 90); }; drawWire();
  const wireTex = new THREE.CanvasTexture(wc); wireTex.colorSpace = THREE.SRGBColorSpace;
  const wire = new THREE.Mesh(flat(PW - .16, PH - .16, R - .08), new THREE.MeshBasicMaterial({ map: wireTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  wire.position.z = FZ + .001; phone.add(wire);

  // glow behind the phone
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  { const x = gc.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), color: HOT, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  glow.visible = false; scene.add(glow); // the light behind the phone is drawn in CSS: see-through WebGL gradients turn speckled on iPhones

  /* ---------- hero orbit: two rings and three glass beads that carry the labels ---------- */
  const orbit = new THREE.Group(); orbit.visible = false; scene.add(orbit);
  const RR = 1.72, sats = [...document.querySelectorAll('.sat')];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, toneMapped: false });
  const ringHot = new THREE.MeshBasicMaterial({ color: HOT, transparent: true, opacity: .7, toneMapped: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(RR, .005, 6, 160), ringMat); ring1.rotation.x = Math.PI / 2; orbit.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(RR * 1.22, .004, 6, 160, Math.PI * 1.35), ringHot); ring2.rotation.x = Math.PI / 2; orbit.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(RR * .8, .003, 6, 120), ringMat); ring3.rotation.x = Math.PI / 2; orbit.add(ring3);
  const beadMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: .1, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.6, transparent: true, opacity: .92 });
  const beadHot = new THREE.MeshStandardMaterial({ color: HOT, emissive: HOT, emissiveIntensity: .9, roughness: .3 });
  const beads = [0, 1, 2].map(i => { const b = new THREE.Mesh(new THREE.SphereGeometry(i ? .07 : .085, 24, 16), i === 1 ? beadHot : beadMat); orbit.add(b); return b; });
  orbit.rotation.set(.34, 0, -.2);
  let OS = 0, OV = 0; const wv = new THREE.Vector3();

  /* ---------- screens ---------- */
  const F = (w, px, fam = 'Archivo') => `${w} ${px}px ${fam === 'mono' ? '"JB Mono", monospace' : 'Archivo, sans-serif'}`;
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const cover = (img, fx = .5, fy = .5) => {
    if (!img) { g.fillStyle = '#222'; g.fillRect(0, 0, SW, SH); return; }
    const iw = img.videoWidth || img.width, ih = img.videoHeight || img.height, s = Math.max(SW / iw, SH / ih), dw = iw * s, dh = ih * s;
    g.drawImage(img, (SW - dw) * fx, (SH - dh) * fy, dw, dh);
  };
  const fmt = n => Math.round(n).toLocaleString('en-MY');
  const mono = (txt, x, y, col, px = 22, align = 'left') => { g.font = F(500, px, 'mono'); g.fillStyle = col; g.textAlign = align; g.fillText(txt, x, y); g.textAlign = 'left'; };
  const screens = [
    t => { // hero
      cover(imgPortrait, .5, .2);
      g.fillStyle = PAPER; g.beginPath(); g.roundRect(0, SH - 450, SW, 520, 44); g.fill();
      mono('ZAIN.EL', 44, 84, W0); mono('2027', SW - 44, 84, W0, 22, 'right');
      g.font = F(800, 96); g.fillStyle = INK;
      ['Strategy.', 'Content.', 'Build.'].forEach((s, i) => { g.globalAlpha = ease((t - .25 - i * .12) * 2.2); g.fillText(s, 40, SH - 330 + i * 98); }); g.globalAlpha = 1;
      g.fillStyle = HOT; g.fillRect(44, SH - 96, 22, 22); mono('PORTFOLIO 2027', 84, SH - 77, INK, 20);
    },
    t => { // strategy
      g.fillStyle = PAPER; g.fillRect(0, 0, SW, SH); const k = ease(t / 1.5);
      mono('MONTHLY REVENUE', 44, 96, GREY); mono('E-COMMERCE', SW - 44, 96, GREY, 22, 'right');
      g.fillStyle = INK; g.font = F(800, 30); g.fillText('RM', 44, 214); g.font = `800 124px Archivo, sans-serif`; g.fillText(fmt(488555 + (606049 - 488555) * k), 40, 322);
      g.fillStyle = HOT; g.beginPath(); g.roundRect(44, 362, 208, 68, 34); g.fill(); g.fillStyle = ON; g.font = F(800, 36); g.fillText('+' + (24 * k).toFixed(1) + '%', 70, 409);
      mono('MONTH ON MONTH', 276, 406, GREY, 20);
      const base = SH - 330, maxH = 560, bw = 250;
      [[44, .806, SUN, 'BEFORE', 'RM488,555'], [346, 1, HOT, 'AFTER', 'RM606,049']].forEach(([x, v, c, l, n], i) => {
        const h = maxH * v * ease((t - .1 - i * .18) / 1.2); g.fillStyle = c; g.fillRect(x, base - h, bw, h);
        mono(l, x, base + 44, GREY, 20); g.fillStyle = INK; g.font = F(700, 34); g.fillText(n, x, base + 90);
      });
      g.fillStyle = RULE; g.fillRect(44, SH - 190, SW - 88, 2);
      mono('ORDERS', 44, SH - 132, GREY, 20); g.fillStyle = INK; g.font = F(800, 54); g.fillText(fmt(14798 + (17779 - 14798) * k), 44, SH - 70);
      mono('+20.1%', SW - 44, SH - 78, INK, 30, 'right');
    },
    t => { // content
      if (vid.readyState >= 2) cover(vid, .5, .5); else cover(imgOnset, .93, .5);
      let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, 'rgba(11,11,12,.7)'); gr.addColorStop(1, 'rgba(11,11,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, SW, 300);
      gr = g.createLinearGradient(0, SH * .5, 0, SH); gr.addColorStop(0, 'rgba(11,11,12,0)'); gr.addColorStop(.8, 'rgba(11,11,12,.9)'); g.fillStyle = gr; g.fillRect(0, SH * .5, SW, SH * .5);
      g.fillStyle = HOT; g.beginPath(); g.arc(58, 88, 11, 0, TAU); g.fill(); mono('REC  00:' + String(Math.min(59, Math.floor(12 + t * 1))).padStart(2, '0'), 84, 96, W0);
      mono('9:16', SW - 44, 96, W0, 22, 'right');
      g.fillStyle = HOT; g.beginPath(); g.roundRect(44, SH - 520, 108, 108, 30); g.fill(); g.fillStyle = ON; g.beginPath(); g.moveTo(84, SH - 494); g.lineTo(84, SH - 438); g.lineTo(128, SH - 466); g.closePath(); g.fill();
      g.font = F(800, 80); g.fillStyle = W0; ['Made for', 'the scroll.'].forEach((s, i) => g.fillText(s, 40, SH - 300 + i * 84));
      g.fillStyle = 'rgba(244,241,234,.3)'; g.fillRect(44, SH - 120, SW - 88, 6); g.fillStyle = HOT; g.fillRect(44, SH - 120, (SW - 88) * (.18 + .5 * ease(t / 1.8)), 6);
      mono('TIKTOK · REELS · SHORTS', 44, SH - 66, W0, 20);
    },
    t => { // build
      g.fillStyle = CODE; g.fillRect(0, 0, SW, SH);
      [HOT, SUN, DOT3].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(58 + i * 34, 84, 10, 0, TAU); g.fill(); });
      mono('site.js', SW - 44, 92, GREY, 22, 'right');
      const code = [['const', ' site', ' = {'], ['', '  strategy', ': true,'], ['', '  story', ': true,'], ['', '  speed', ': "fast",'], ['', '}', ''], ['', '', ''], ['await', ' ship', '(site)']];
      const shown = t * 9; g.font = F(500, 34, 'mono');
      code.forEach((ln, i) => { if (i > shown) return; let x = 44; const y = 210 + i * 58;
        mono(String(i + 1).padStart(2, '0'), x, y, '#8296A8', 26); x += 62; g.font = F(500, 34, 'mono');
        [[ln[0], DEEP], [ln[1], INK], [ln[2], GREY]].forEach(([s, c]) => { g.fillStyle = c; g.fillText(s, x, y); x += g.measureText(s).width; }); });
      const k = ease((t - .7) / 1); g.globalAlpha = k; const y0 = 700 + (1 - k) * 60;
      g.fillStyle = NOTE; g.beginPath(); g.roundRect(44, y0, SW - 88, 500, 28); g.fill();
      mono('PREVIEW', 78, y0 + 62, GREY, 20); g.fillStyle = INK; g.font = F(800, 62); g.fillText('Ideas become', 76, y0 + 160); g.fillText('products.', 76, y0 + 226);
      g.fillStyle = RULE; g.fillRect(78, y0 + 270, 330, 14); g.fillRect(78, y0 + 304, 250, 14);
      g.fillStyle = HOT; g.beginPath(); g.roundRect(78, y0 + 370, 250, 84, 42); g.fill(); g.fillStyle = ON; g.font = F(800, 32); g.fillText('Ship it  →', 116, y0 + 424);
      g.globalAlpha = 1; mono('WEB · APPS · AUTOMATION', 44, SH - 66, GREY, 20);
    },
    t => { // contact
      g.fillStyle = TALK; g.fillRect(0, 0, SW, SH);
      mono('GET IN TOUCH', 44, 96, INK); g.fillStyle = INK; g.fillRect(SW - 66, 76, 22, 22);
      g.font = F(800, 150); ["Let's", 'talk.'].forEach((s, i) => { g.globalAlpha = ease((t - .15 - i * .12) * 2); g.fillText(s, 36, 330 + i * 140); }); g.globalAlpha = 1;
      [['WHATSAPP', '+60 11-2313 3696'], ['EMAIL', 'zainthworkspace'], ['LINKEDIN', 'awangku-asad']].forEach(([l, v], i) => {
        const y = SH - 520 + i * 150; g.fillStyle = PAPER; g.beginPath(); g.roundRect(44, y, SW - 88, 124, 26); g.fill();
        mono(l, 76, y + 48, GREY, 20); g.fillStyle = INK; g.font = F(700, 38); g.fillText(v, 76, y + 96);
        g.fillStyle = DEEP; g.font = F(800, 40); g.textAlign = 'right'; g.fillText('→', SW - 76, y + 78); g.textAlign = 'left';
      });
    },
  ];
  let cur = 0, prev = 0, mix = 1, tScr = 0, prevT = 9, curT = 0, lastT = -1;
  const paint = () => {
    g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (mix < .5) screens[prev](prevT); else screens[cur](curT);
    g.globalAlpha = 1;
    if (mix < 1) { g.fillStyle = `rgba(${FADE},${Math.sin(mix * Math.PI)})`; g.fillRect(0, 0, SW, SH); }
    scrTex.needsUpdate = true;
  };
  paint();

  /* ---------- stages and poses ---------- */
  const stages = [...document.querySelectorAll('[data-stage]')].map(el => ({ el, name: el.dataset.stage, x: 0, y: 0, w: 1, h: 1, vis: 0, near: false }));
  const sHero = stages.find(s => s.name === 'hero'), sDisc = stages.find(s => s.name === 'disc');
  const heroEl = document.getElementById('hero'), discEl = document.getElementById('disciplines'), stickyEl = discEl && discEl.querySelector('.disc-sticky');
  const pair = s => !!sHero && !!sDisc && (s === sHero || s === sDisc);
  const c01 = x => x < 0 ? 0 : x > 1 ? 1 : x, lerp = (a, b, t) => a + (b - a) * t;
  const ss = x => { x = c01(x); return x * x * (3 - 2 * x); }, sm = x => { x = c01(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  let active = null; const origin = new THREE.Vector2();
  const P = { x: 0, y: -99, z: 0 }, V = { x: 0, y: 0, z: 0 }, Rt = { x: .4, y: -TAU * .6, z: .3 }, RV = { x: 0, y: 0, z: 0 };
  let S = .5, SV = 0, EX = 0, EXV = 0, GL = 0, turn = 0, born = false;
  // hand: 0 at the top of the page, 1 when the first chapter locks in place. q: 0..3 through the three chapters.
  let hand = 0, lift = 0, flip = 0, q = 0, TH = 0, THV = 0, thInit = false;
  const col = new THREE.Color(0x202226), colT = new THREE.Color(), colB = new THREE.Color();
  const measure = () => {
    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      s.w = r.width / cw * W; s.h = r.height / ch * H; s.x = ((r.left + r.width / 2) / cw - .5) * W; s.y = -((r.top + r.height / 2) / ch - .5) * H;
      s.vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * r.width;
      s.near = r.bottom > -innerHeight * .6 && r.top < innerHeight * 1.6;
    }
    if (discEl && stickyEl) {
      const r = discEl.getBoundingClientRect(), hh = (heroEl && heroEl.offsetHeight) || innerHeight, span = r.height - stickyEl.offsetHeight - hh;
      // the chapters are pinned under the hero, so the first screen of scroll is the hand-over
      hand = c01(-r.top / hh); lift = hand * hh / ch * H;
      const d = span > 0 ? c01((-r.top - hh) / span) * 15.2 : 0; flip = (hand + Math.min(.4, d)) / 1.4; q = d < 3 ? d / 3 : d < 8.4 ? 1 + (d - 3) / 5.4 : d < 9 ? 2 + (d - 8.4) / 3 : Math.min(2.999, 2.2 + (d - 9) / 6.2 * .8); // same pacing as site.js
    }
    let best = active;
    for (const s of stages) if (s.vis > (best ? best.vis * (best === active ? 1.2 : 1) : 0)) best = s;
    const from = active; active = best;
    if (!active) return;
    // between the hero and the first chapter the phone is carried from one stage to the other by the scroll itself,
    // so it holds its place on screen while the page moves behind it
    let nx = active.x, ny = active.y;
    if (pair(active)) { nx = lerp(sHero.x, sDisc.x, sm(hand)); ny = lerp(sHero.y - lift, sDisc.y, sm(hand)); } // the hero's own scroll is taken out, so the phone glides
    if (from && from !== active && !(pair(from) && pair(active))) {
      let wy = P.y + origin.y; if (Math.abs(wy - ny) > H * 1.1) { wy = ny + Math.sign(wy - ny || 1) * H * .95; V.y = 0; }
      P.x = P.x + origin.x - nx; P.y = wy - ny;
    }
    origin.set(nx, ny);
  };
  const POSES = {
    hero: { rx: -.07, ry: -.38, rz: .06, c: 0xffc84a, n: 0x2f66ad, gl: .55, s: 0, k: 1.04, ex: 0 },
    d0: { rx: -.04, ry: -.4, rz: .04, c: 0xffffff, n: 0x1b212b, gl: 0, s: 1, k: 1, ex: 0 },
    d1: { rx: -.02, ry: .4, rz: -.05, c: 0x8fc8f2, n: 0x94702c, gl: 0, s: 2, k: 1, ex: 0 },
    d2: { rx: -.26, ry: -.74, rz: .12, c: 0xffe08a, n: 0x2f66ad, gl: 0, s: 3, k: .8, ex: 1 },
    end: { rx: -.08, ry: .42, rz: -.06, c: 0xf3f8fd, n: 0x1b212b, gl: .55, s: 4, k: 1, ex: 0 },
  };
  const LINE = [POSES.hero, POSES.d0, POSES.d1, POSES.d2];
  // One full turn per change of screen, tied to the scroll: th counts turns (0 hero, 1 strategy, 2 content, 3 build).
  // Inside a chapter the phone only drifts a few degrees; the turn happens across the hand-over between two chapters.
  const DRIFT = .06, FLIP = .17;
  const turnsAt = () => sm((flip - .05) / .92) + (1 - DRIFT) * (sm((q - (1 - FLIP)) / (2 * FLIP)) + sm((q - (2 - FLIP)) / (2 * FLIP))) + DRIFT * (q - .5) + .5 * DRIFT * (1 - hand);
  const fitOf = s => Math.min(s.h * .8 / PH, s.w * .74 / (PW * 1.3));

  /* ---------- day and night: pastel plastic by day, brushed metal by night ---------- */
  let snap = true;
  const dress = () => {
    bodyMat.metalness = night ? .82 : .08; bodyMat.roughness = night ? .3 : .36; bodyMat.envMapIntensity = night ? 1.5 : 1.25;
    bezel.material.color.set(night ? 0x6d88a3 : 0x1e2d3d); dot.material.color.set(night ? ON : HOT); sheetM.color.set(night ? 0x9fc9ee : 0xcfe9fc);
    drawWire(); wireTex.needsUpdate = true; dirty = true; snap = true;
  };
  addEventListener('modechange', () => { night = root.dataset.mode === 'dark'; ({ HOT, SUN, DEEP, INK, PAPER, GREY, CODE, NOTE, RULE, DOT3, FADE, TALK } = night ? NIGHT : DAY); dress(); });

  /* ---------- pointer: drag to spin ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ptr = { x: 0, y: 0, in: false };
  const U = { x: 0, y: 0, vx: 0, vy: 0 }; let drag = null, hover = false, eat = false;
  const setPtr = e => { ptr.x = e.clientX / cw * 2 - 1; ptr.y = -(e.clientY / ch * 2 - 1); ptr.in = true; };
  const hit = () => { if (!phone.visible) return false; ndc.set(ptr.x, ptr.y); ray.setFromCamera(ndc, camera); return ray.intersectObject(proxy, false).length > 0; };
  const blocked = e => !active || !active.near || e.target.closest('.nav,.menu,dialog') || document.body.classList.contains('locked');
  addEventListener('pointermove', e => {
    setPtr(e);
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY;
      if (drag.touch) {
        // a finger that lands on the phone is usually about to scroll: only a clearly sideways drag spins it
        if (!drag.far) { const ax = Math.abs(e.clientX - drag.sx), ay = Math.abs(e.clientY - drag.sy); if (ax > 10 && ax > ay * 1.4) { drag.far = true; eat = true; } return; }
        U.y += dx * .011; U.vy = dx * .6; return;
      }
      U.y += dx * .011; U.x = Math.max(-.9, Math.min(.9, U.x + dy * .007)); U.vy = dx * .6; U.vx = dy * .3;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) { drag.far = true; eat = true; }
    }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.button || blocked(e)) return; setPtr(e); if (!hit()) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    drag = { id: e.pointerId, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, far: false, touch: e.pointerType !== 'mouse' }; root.classList.add('grabbing');
  }, { passive: false });
  const release = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; root.classList.remove('grabbing'); setTimeout(() => eat = false, 0); };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('click', e => { if (eat) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerleave', () => ptr.in = false);

  /* ---------- loop ---------- */
  const sp = (x, v, target, k, c, dt) => v + ((target - x) * k - v * c) * dt;
  let heroIdx = 0, heroClock = 0, fr = 0, last = performance.now(), t0 = last, sy = scrollY, sv = 0, shown = false, wasNear = true, wasEnd = false, dirty = true, held = false;
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000); last = now; if (document.hidden) return;
    measure();
    if (!active || !active.near) { if (wasNear) { renderer.clear(); wasNear = false; } return; }
    wasNear = true;
    const t = (now - t0) / 1000, atEnd = active.name === 'end';
    if (!born) { if (!window.__go) return; born = true; phone.visible = true; P.x = 0; P.y = -H * 1.05; S = .55; }

    // turns follow the scroll, eased so the phone never snaps or overshoots
    const thT = atEnd ? 3 : turnsAt();
    if (!thInit || reduced) { TH = thT; THV = 0; thInit = true; } else { THV = sp(TH, THV, thT, 120, 22, dt); TH += THV * dt; }
    const near = TH - Math.round(TH), away = Math.sin(near * Math.PI) ** 2;   // 0 facing us, 1 with its back to us

    // in the hero the phone presents all four screens in turn; the clock holds while the page is being scrolled
    const cycling = !atEnd && hand < .08 && !reduced;
    if (cycling !== !held) { held = !cycling; root.classList.toggle('hero-hold', held); }
    let timed = false;
    if (cycling) { heroClock += dt; if (heroClock >= 4.6) { heroClock = 0; heroIdx = (heroIdx + 1) % 4; timed = true; } }
    if (root.dataset.hs !== String(heroIdx)) root.dataset.hs = heroIdx;
    const want = atEnd ? 4 : TH < .5 ? heroIdx : TH < 1.5 ? 1 : TH < 2.5 ? 2 : 3;
    if (want !== cur) {
      // scroll-driven changes happen while the back of the phone faces us, so they need no fade;
      // timed ones (the hero cycle, arriving at the contact section) keep their spin and fade
      const spin = timed || atEnd || wasEnd;
      if (spin && !reduced) turn += timed || want > cur ? -1 : 1;
      prev = cur; prevT = curT; cur = want; tScr = 0; dirty = true; mix = spin || reduced ? 0 : 1;
    }
    wasEnd = atEnd;
    const facing = Math.abs(near) < .22;
    if (facing || mix < 1) tScr += dt;   // each screen plays its short intro once it is in view, and always finishes
    if (mix < 1) mix = Math.min(1, mix + dt * 2.2);
    curT = tScr;
    const live = cur === 2 && !reduced && facing; if (live && vid.paused) vid.play().catch(() => {}); else if (!live && !vid.paused) vid.pause();
    if (dirty || ((mix < 1 || (facing && tScr < 2) || (live && vid.readyState >= 2)) && (fr++ & 1))) { paint(); dirty = false; }

    sv += ((scrollY - sy) / Math.max(dt, .001) - sv) * .12; sy = scrollY;
    const lean = reduced || coarse ? 0 : Math.max(-.16, Math.min(.16, sv * .00012));
    if (!coarse && !drag) { const h = ptr.in && !document.body.classList.contains('locked') && hit(); if (h !== hover) { hover = h; document.body.classList.toggle('can-grab', h); } }
    if (!drag) { U.vy = sp(U.y, U.vy, 0, 16, 3.4, dt); U.y += U.vy * dt; U.vx = sp(U.x, U.vx, 0, 22, 5, dt); U.x += U.vx * dt; }

    // pose: blended along the scroll, never switched
    let p = POSES.end, pb = POSES.end, pf = 0;
    if (!atEnd) { const i = Math.max(0, Math.min(2, Math.floor(TH))); p = LINE[i]; pb = LINE[i + 1]; pf = ss((TH - i - .2) / .6); }
    const m = k => lerp(p[k], pb[k], pf);
    const s = active, fit = (pair(s) ? lerp(fitOf(sHero), fitOf(sDisc), sm(hand)) : fitOf(s)) * m('k');
    let tx = 0, ty = 0, rx = m('rx') + lean + U.x, ry = m('ry') + turn * TAU + U.y, rz = m('rz');
    if (!reduced) {
      const calm = 1 - away;
      ty += Math.sin(t * .9) * .07 * calm + away * .1; rz += Math.sin(t * .6) * .02 * calm; rx += Math.sin(t * .7) * .025 * calm;
      // a slight bank through each turn, like a phone being turned over in the hand
      rx += Math.sin(near * TAU) * .07; rz -= Math.sin(near * TAU) * .04;
      if (!atEnd) { const idle = 1 - ss(hand / .3); ry += Math.sin(t * .5) * .26 * idle; rx += Math.sin(t * .37) * .05 * idle; }
    }
    if (!atEnd && !reduced) { const v = Math.sin(Math.PI * c01((q - 1.15) / .7)); ry -= .62 * v * v; rx += .05 * v; } // content: the phone swings slowly while the film plays
    if (!atEnd && !reduced) { const w = c01((q - 2.2) / .8); ry += 1.3 * sm((w - .24) / .46) - .5 * sm((w - .78) / .2); rx += .16 * sm((w - .24) / .5); }
    if (!coarse && ptr.in && !reduced && !drag) { ry += ptr.x * .22; rx -= ptr.y * .14; tx += ptr.x * .08; }
    V.x = sp(P.x, V.x, tx, 70, 16.7, dt); V.y = sp(P.y, V.y, ty, 70, 16.7, dt); P.x += V.x * dt; P.y += V.y * dt;
    RV.x = sp(Rt.x, RV.x, rx, 60, 15.5, dt); RV.y = sp(Rt.y, RV.y, ry, 24, 7.6, dt); RV.z = sp(Rt.z, RV.z, rz, 60, 15.5, dt);
    Rt.x += RV.x * dt; Rt.y += RV.y * dt; Rt.z += RV.z * dt;
    SV = sp(S, SV, fit * (hover || drag ? 1.03 : 1) * (1 - away * .1), 80, 17.9, dt); S += SV * dt;
    // build chapter: the phone comes apart early, stays apart while it swings round and its layers breathe, then closes again
    const u = c01((q - 2.2) / .8), open = ss(u / .2) * (1 + .28 * Math.sin(Math.PI * c01((u - .2) / .62))) * (1 - sm((u - .84) / .13)); EXV = sp(EX, EXV, m('ex') * (reduced ? 1 : open), 50, 14.2, dt); EX += EXV * dt; const e = Math.max(0, EX);
    GL += (m('gl') - GL) * Math.min(1, dt * 4);
    colT.set(night ? p.n : p.c).lerp(colB.set(night ? pb.n : pb.c), pf); col.lerp(colT, snap ? 1 : Math.min(1, dt * 5)); snap = false; bodyMat.color.copy(col); bodyMat.emissive.copy(col).multiplyScalar(night ? .07 : .28);

    phone.position.set(P.x + origin.x, P.y + origin.y, 0); phone.rotation.set(Rt.x, Rt.y - (reduced ? 0 : TH * TAU), Rt.z); phone.scale.setScalar(S);
    screenG.position.z = e * .7; wire.position.z = FZ + .001 + e * .35; wire.material.opacity = Math.min(1, e * 1.4); wire.visible = e > .01;
    glass.position.z = FZ + .004 + e * 1.3; glassEdge.material.opacity = 0;
    const bz = Math.min(1, e * 2); bezel.scale.set(lerp(.9, 1, bz), lerp(.94, 1, bz), 1); // hidden while closed so the phone's own colour frames the screen; the opened screen gets its dark edge
    const gk = Math.min(1, e * 1.5); sheet.visible = e > .01; glass.visible = !sheet.visible; sheet.position.z = FZ + .01 + e * 1.3;
    sheetM.opacity = .26 * gk; rimM.opacity = .95 * gk; rimW.opacity = (night ? .55 : .9) * gk; glareM.opacity = (night ? .24 : .62) * gk; glareM.map.offset.x = Math.sin(phone.rotation.y) * .12;
    glow.position.set(phone.position.x, phone.position.y, -2); glow.scale.setScalar(S * 6.4); glow.material.opacity = GL;
    // orbit lives in the hero only: it opens with the entrance and widens away on scroll
    const hp2 = s.name === 'hero' ? Math.min(1, Math.max(0, scrollY / (innerHeight * .7))) : 1, oOn = false;
    OV = sp(OS, OV, oOn ? 1 : 0, 26, 8.5, dt); OS += OV * dt; const os = Math.max(0, OS);
    orbit.visible = os > .01;
    if (orbit.visible) {
      const a0 = reduced ? .6 : t * .32 + scrollY * .004;
      orbit.position.copy(phone.position); orbit.scale.setScalar(S * (os * (1 + hp2 * .9)));
      orbit.rotation.x = .34 + (reduced ? 0 : Math.sin(t * .4) * .05 + (coarse ? 0 : -ptr.y * .08)); orbit.rotation.z = -.2 + (coarse || reduced ? 0 : ptr.x * .05);
      ring2.rotation.z = -a0 * .6; ringMat.opacity = .22 * os * (1 - hp2); ringHot.opacity = .7 * os * (1 - hp2); beadMat.opacity = .92 * (1 - hp2);
      beads.forEach((b, i) => {
        const a = a0 + i * TAU / 3, r = RR; b.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); b.visible = hp2 < .95;
        const el = sats[i]; if (!el) return;
        b.getWorldPosition(wv); const depth = Math.sin(a), k = camera.position.z / (camera.position.z - wv.z);
        const lim = Math.max(40, Math.min(active.w / W * cw, cw) / 2 - 58), px = Math.max(-lim, Math.min(lim, (wv.x * k - origin.x) / W * cw)), py = -(wv.y * k - origin.y) / H * ch;
        const o = Math.max(0, Math.min(1, .5 + depth * .75)) * os * (1 - hp2 * 1.6);
        el.style.opacity = Math.max(0, o).toFixed(3); el.style.transform = `translate3d(${px.toFixed(1)}px,${(py - 30).toFixed(1)}px,0) translate(-50%,-100%) scale(${(.82 + depth * .16).toFixed(3)})`;
      });
    } else sats.forEach(el => { el.style.opacity = 0; });
    renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add('gl'); }
  };
  dress(); phone.visible = true; try { renderer.compile(scene, camera); } catch (e) {} phone.visible = false;
  window.__sceneReady = true;
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => root.classList.add('gl'));
}
