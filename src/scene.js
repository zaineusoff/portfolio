// One 3D phone that follows the page: it sits in the hero, turns and changes screen and colour
// for each discipline, opens into layers for "Build", and lands beside the contact details.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement, canvas = document.getElementById('gl');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(hover: none)').matches;
const HOT = '#FF4B14', INK = '#0B0B0C', PAPER = '#F4F1EA';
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
  const rim = new THREE.DirectionalLight(0xff6a3a, 2.2); rim.position.set(5, -2, -4); scene.add(rim);

  let cw = 1, ch = 1, W = 1, H = 1;
  const resize = () => {
    cw = canvas.clientWidth; ch = canvas.clientHeight; renderer.setSize(cw, ch, false);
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
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x202226, metalness: .92, roughness: .3, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: 1.25 });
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
  const bezel = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshBasicMaterial({ color: 0x020203 })); bezel.position.z = FZ; screenG.add(bezel);
  const display = new THREE.Mesh(flat(PW - .16, PH - .16, R - .08), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })); display.position.z = FZ + .002; screenG.add(display);
  const glass = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 1, roughness: .06, envMapIntensity: .55, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glass.position.z = FZ + .004; phone.add(glass);
  const glassEdge = new THREE.Mesh(flat(PW - .05, PH - .05, R - .025), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  glass.add(glassEdge);

  // wireframe layer, only seen when the phone opens
  const wc = document.createElement('canvas'); wc.width = SW; wc.height = SH;
  { const w = wc.getContext('2d'); w.strokeStyle = HOT; w.lineWidth = 5; w.fillStyle = 'rgba(255,75,20,.10)';
    const box = (x, y, bw, bh) => { w.beginPath(); w.roundRect(x, y, bw, bh, 18); w.fill(); w.stroke(); };
    box(40, 60, 560, 90); box(40, 190, 560, 420); w.beginPath(); w.moveTo(40, 190); w.lineTo(600, 610); w.moveTo(600, 190); w.lineTo(40, 610); w.stroke();
    box(40, 650, 270, 250); box(330, 650, 270, 250); box(40, 940, 560, 70); box(40, 1040, 560, 70); box(40, 1140, 360, 70); box(40, SH - 150, 560, 90); }
  const wireTex = new THREE.CanvasTexture(wc); wireTex.colorSpace = THREE.SRGBColorSpace;
  const wire = new THREE.Mesh(flat(PW - .16, PH - .16, R - .08), new THREE.MeshBasicMaterial({ map: wireTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  wire.position.z = FZ + .001; phone.add(wire);

  // glow behind the phone
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  { const x = gc.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
  const glowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uT: { value: 0 }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uT, uA;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, v = 0.; for (int k = 0; k < 4; k++){ v += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
      void main(){
        vec2 p = vUv - .5; float d = length(p * vec2(1., 1.15));
        float w = fbm(p * 3.2 + vec2(uT * .05, -uT * .035)); float w2 = fbm(p * 6. + w * 1.6 - uT * .04);
        float core = smoothstep(.5, 0., d), halo = smoothstep(.5, .12, d);
        float rays = pow(max(0., 1. - abs(p.x + (w - .5) * .12) * 5.5), 3.) * smoothstep(.5, -.1, p.y) * smoothstep(-.5, -.05, p.y);
        vec3 ember = vec3(1., .29, .08), rose = vec3(.95, .18, .38), gold = vec3(1., .62, .25);
        vec3 c = ember * core * core * (.35 + .9 * w2) + rose * halo * pow(w, 2.2) * .55 + gold * rays * .22 + ember * pow(core, 6.) * .5;
        c *= uA; c += (h(vUv * 900. + uT) - .5) * .018 * halo * uA;
        c = max(c, 0.); gl_FragColor = vec4(c, min(1., max(c.r, max(c.g, c.b))));
      }` });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
  scene.add(glow);

  /* ---------- hero orbit: two rings and three glass beads that carry the labels ---------- */
  const orbit = new THREE.Group(); orbit.visible = false; scene.add(orbit);
  const RR = 1.72, sats = [...document.querySelectorAll('.sat')];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .22, toneMapped: false });
  const ringHot = new THREE.MeshBasicMaterial({ color: HOT, transparent: true, opacity: .7, toneMapped: false });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(RR, .005, 6, 160), ringMat); ring1.rotation.x = Math.PI / 2; orbit.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(RR * 1.22, .004, 6, 160, Math.PI * 1.35), ringHot); ring2.rotation.x = Math.PI / 2; orbit.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(RR * .8, .003, 6, 120), ringMat); ring3.rotation.x = Math.PI / 2; orbit.add(ring3);
  // glass droplets: a bright rim, a hard highlight and almost nothing in the middle
  const dropOf = tint => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { uO: { value: 0 }, uC: { value: new THREE.Color(tint) } },
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `precision highp float; varying vec3 vN, vV; uniform float uO; uniform vec3 uC;
      void main(){ vec3 N = normalize(vN), V = normalize(vV); float f = pow(1. - max(dot(N, V), 0.), 2.4);
        float s1 = pow(max(dot(reflect(-normalize(vec3(-.5, .75, .55)), N), V), 0.), 70.), s2 = pow(max(dot(reflect(-normalize(vec3(.6, -.5, .4)), N), V), 0.), 14.);
        vec3 c = uC * (f * .95 + .035) + vec3(1.) * s1 * .95 + vec3(1., .45, .2) * s2 * .3 + vec3(1., .5, .25) * pow(f, 5.) * .5;
        c *= uO; gl_FragColor = vec4(c, min(1., max(c.r, max(c.g, c.b)))); }` });
  const beadMats = [dropOf(0xffffff), dropOf(0xff8a5c), dropOf(0xffffff)];
  const pebble = new THREE.SphereGeometry(1, 40, 28);
  const beads = [0, 1, 2].map(i => { const b = new THREE.Mesh(pebble, beadMats[i]); const r = [.2, .15, .17][i]; b.scale.set(r, r, r * .86); b.userData.r = r; b.renderOrder = 3; orbit.add(b); return b; });
  // glowing floor disc and slow dust
  const fc = document.createElement('canvas'); fc.width = fc.height = 256;
  { const x = fc.getContext('2d'), gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,120,60,.85)'); gr.addColorStop(.35, 'rgba(255,75,20,.28)'); gr.addColorStop(1, 'rgba(255,75,20,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); }
  const floorMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(fc), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(RR * 3.4, RR * 3.4), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.5; orbit.add(floor);
  const DN = 110, dpos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) { const a = Math.random() * TAU, r = 1.1 + Math.random() * 2.6; dpos[i * 3] = Math.cos(a) * r; dpos[i * 3 + 1] = (Math.random() - .5) * 3.4; dpos[i * 3 + 2] = Math.sin(a) * r; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ color: 0xffd2b8, size: .028, sizeAttenuation: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const dust = new THREE.Points(dustGeo, dustMat); orbit.add(dust);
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
      const gr = g.createLinearGradient(0, SH * .35, 0, SH); gr.addColorStop(0, 'rgba(11,11,12,0)'); gr.addColorStop(.75, 'rgba(11,11,12,.92)'); g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
      mono('ZAIN.EL', 44, 84, PAPER); mono('2027', SW - 44, 84, PAPER, 22, 'right');
      g.font = F(800, 96); g.fillStyle = PAPER;
      ['Strategy.', 'Content.', 'Build.'].forEach((s, i) => { g.globalAlpha = ease((t - .25 - i * .12) * 2.2); g.fillText(s, 40, SH - 330 + i * 98); }); g.globalAlpha = 1;
      g.fillStyle = HOT; g.fillRect(44, SH - 96, 22, 22); mono('PORTFOLIO 2027', 84, SH - 77, PAPER, 20);
    },
    t => { // strategy
      g.fillStyle = PAPER; g.fillRect(0, 0, SW, SH); const k = ease(t / 1.5);
      mono('MONTHLY REVENUE', 44, 96, '#6A675F'); mono('E-COMMERCE', SW - 44, 96, '#6A675F', 22, 'right');
      g.fillStyle = INK; g.font = F(800, 30); g.fillText('RM', 44, 214); g.font = `800 124px Archivo, sans-serif`; g.fillText(fmt(488555 + (606049 - 488555) * k), 40, 322);
      g.fillStyle = HOT; g.beginPath(); g.roundRect(44, 362, 208, 68, 34); g.fill(); g.fillStyle = INK; g.font = F(800, 36); g.fillText('+' + (24 * k).toFixed(1) + '%', 70, 409);
      mono('MONTH ON MONTH', 276, 406, '#6A675F', 20);
      const base = SH - 330, maxH = 560, bw = 250;
      [[44, .806, INK, 'BEFORE', 'RM488,555'], [346, 1, HOT, 'AFTER', 'RM606,049']].forEach(([x, v, c, l, n], i) => {
        const h = maxH * v * ease((t - .1 - i * .18) / 1.2); g.fillStyle = c; g.fillRect(x, base - h, bw, h);
        mono(l, x, base + 44, '#6A675F', 20); g.fillStyle = INK; g.font = F(700, 34); g.fillText(n, x, base + 90);
      });
      g.fillStyle = 'rgba(11,11,12,.18)'; g.fillRect(44, SH - 190, SW - 88, 2);
      mono('ORDERS', 44, SH - 132, '#6A675F', 20); g.fillStyle = INK; g.font = F(800, 54); g.fillText(fmt(14798 + (17779 - 14798) * k), 44, SH - 70);
      mono('+20.1%', SW - 44, SH - 78, INK, 30, 'right');
    },
    t => { // content
      if (vid.readyState >= 2) cover(vid, .5, .5); else cover(imgOnset, .93, .5);
      let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, 'rgba(11,11,12,.7)'); gr.addColorStop(1, 'rgba(11,11,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, SW, 300);
      gr = g.createLinearGradient(0, SH * .5, 0, SH); gr.addColorStop(0, 'rgba(11,11,12,0)'); gr.addColorStop(.8, 'rgba(11,11,12,.9)'); g.fillStyle = gr; g.fillRect(0, SH * .5, SW, SH * .5);
      g.fillStyle = HOT; g.beginPath(); g.arc(58, 88, 11, 0, TAU); g.fill(); mono('REC  00:' + String(Math.min(59, Math.floor(12 + t * 1))).padStart(2, '0'), 84, 96, PAPER);
      mono('9:16', SW - 44, 96, PAPER, 22, 'right');
      g.fillStyle = HOT; g.fillRect(44, SH - 520, 108, 108); g.fillStyle = PAPER; g.beginPath(); g.moveTo(84, SH - 494); g.lineTo(84, SH - 438); g.lineTo(128, SH - 466); g.closePath(); g.fill();
      g.font = F(800, 80); g.fillStyle = PAPER; ['Made for', 'the scroll.'].forEach((s, i) => g.fillText(s, 40, SH - 300 + i * 84));
      g.fillStyle = 'rgba(244,241,234,.3)'; g.fillRect(44, SH - 120, SW - 88, 6); g.fillStyle = HOT; g.fillRect(44, SH - 120, (SW - 88) * (.18 + .5 * ease(t / 1.8)), 6);
      mono('TIKTOK · REELS · SHORTS', 44, SH - 66, PAPER, 20);
    },
    t => { // build
      g.fillStyle = INK; g.fillRect(0, 0, SW, SH);
      [HOT, '#3a3a3d', '#3a3a3d'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(58 + i * 34, 84, 10, 0, TAU); g.fill(); });
      mono('site.js', SW - 44, 92, '#8E8A80', 22, 'right');
      const code = [['const', ' site', ' = {'], ['', '  strategy', ': true,'], ['', '  story', ': true,'], ['', '  speed', ': "fast",'], ['', '}', ''], ['', '', ''], ['await', ' ship', '(site)']];
      const shown = t * 9; g.font = F(500, 34, 'mono');
      code.forEach((ln, i) => { if (i > shown) return; let x = 44; const y = 210 + i * 58;
        mono(String(i + 1).padStart(2, '0'), x, y, '#4a4a4d', 26); x += 62; g.font = F(500, 34, 'mono');
        [[ln[0], HOT], [ln[1], PAPER], [ln[2], '#8E8A80']].forEach(([s, c]) => { g.fillStyle = c; g.fillText(s, x, y); x += g.measureText(s).width; }); });
      const k = ease((t - .7) / 1); g.globalAlpha = k; const y0 = 700 + (1 - k) * 60;
      g.fillStyle = '#17171a'; g.beginPath(); g.roundRect(44, y0, SW - 88, 500, 28); g.fill();
      mono('PREVIEW', 78, y0 + 62, '#8E8A80', 20); g.fillStyle = PAPER; g.font = F(800, 62); g.fillText('Ideas become', 76, y0 + 160); g.fillText('products.', 76, y0 + 226);
      g.fillStyle = '#2a2a2e'; g.fillRect(78, y0 + 270, 330, 14); g.fillRect(78, y0 + 304, 250, 14);
      g.fillStyle = HOT; g.beginPath(); g.roundRect(78, y0 + 370, 250, 84, 42); g.fill(); g.fillStyle = INK; g.font = F(800, 32); g.fillText('Ship it  →', 116, y0 + 424);
      g.globalAlpha = 1; mono('WEB · APPS · AUTOMATION', 44, SH - 66, '#8E8A80', 20);
    },
    t => { // contact
      g.fillStyle = HOT; g.fillRect(0, 0, SW, SH);
      mono('GET IN TOUCH', 44, 96, INK); g.fillStyle = INK; g.fillRect(SW - 66, 76, 22, 22);
      g.font = F(800, 150); ["Let's", 'talk.'].forEach((s, i) => { g.globalAlpha = ease((t - .15 - i * .12) * 2); g.fillText(s, 36, 330 + i * 140); }); g.globalAlpha = 1;
      [['WHATSAPP', '+60 11-2313 3696'], ['EMAIL', 'zainthworkspace'], ['LINKEDIN', 'awangku-asad']].forEach(([l, v], i) => {
        const y = SH - 520 + i * 150; g.fillStyle = INK; g.beginPath(); g.roundRect(44, y, SW - 88, 124, 26); g.fill();
        mono(l, 76, y + 48, '#8E8A80', 20); g.fillStyle = PAPER; g.font = F(700, 38); g.fillText(v, 76, y + 96);
        g.fillStyle = HOT; g.font = F(800, 40); g.textAlign = 'right'; g.fillText('→', SW - 76, y + 78); g.textAlign = 'left';
      });
    },
  ];
  let cur = 0, prev = 0, mix = 1, tScr = 0, prevT = 9, curT = 0, lastT = -1;
  const paint = () => {
    g.setTransform(K, 0, 0, K, 0, 0); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    if (mix < .5) screens[prev](prevT); else screens[cur](curT);
    g.globalAlpha = 1;
    if (mix < 1) { g.fillStyle = `rgba(11,11,12,${Math.sin(mix * Math.PI)})`; g.fillRect(0, 0, SW, SH); }
    scrTex.needsUpdate = true;
  };
  paint();

  /* ---------- stages and poses ---------- */
  const stages = [...document.querySelectorAll('[data-stage]')].map(el => ({ el, name: el.dataset.stage, x: 0, y: 0, w: 1, h: 1, vis: 0, near: false }));
  let active = null; const origin = new THREE.Vector2();
  const P = { x: 0, y: -99, z: 0 }, V = { x: 0, y: 0, z: 0 }, Rt = { x: .4, y: -TAU * .6, z: .3 }, RV = { x: 0, y: 0, z: 0 };
  let S = .5, SV = 0, EX = 0, EXV = 0, GL = 0, turn = 0, born = false;
  const col = new THREE.Color(0x202226), colT = new THREE.Color();
  const measure = () => {
    for (const s of stages) {
      const r = s.el.getBoundingClientRect();
      s.w = r.width / cw * W; s.h = r.height / ch * H; s.x = ((r.left + r.width / 2) / cw - .5) * W; s.y = -((r.top + r.height / 2) / ch - .5) * H;
      s.vis = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * r.width;
      s.near = r.bottom > -innerHeight * .6 && r.top < innerHeight * 1.6;
    }
    let best = active;
    for (const s of stages) if (s.vis > (best ? best.vis * (best === active ? 1.2 : 1) : 0)) best = s;
    if (best !== active) {
      const from = active; active = best;
      if (from) { let wy = P.y + origin.y; if (Math.abs(wy - active.y) > H * 1.1) { wy = active.y + Math.sign(wy - active.y || 1) * H * .95; V.y = 0; } P.x = P.x + origin.x - active.x; P.y = wy - active.y; }
    }
    if (active) origin.set(active.x, active.y);
  };
  const POSES = {
    hero: { rx: -.08, ry: -.36, rz: .07, c: 0x202226, gl: .8, s: 0, k: .92 },
    d0: { rx: -.04, ry: -.4, rz: .04, c: 0x0c0c0e, gl: 0, s: 1, k: 1 },
    d1: { rx: -.02, ry: .4, rz: -.05, c: 0xff4b14, gl: .4, s: 2, k: 1 },
    d2: { rx: -.26, ry: -.74, rz: .12, c: 0xd6d4ce, gl: 0, s: 3, k: .8, ex: 1 },
    end: { rx: -.08, ry: .42, rz: -.06, c: 0x202226, gl: .45, s: 4, k: 1 },
  };
  const pose = () => active.name === 'disc' ? POSES['d' + (+root.dataset.step || 0)] : POSES[active.name] || POSES.hero;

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
      U.y += dx * .011; U.x = Math.max(-.9, Math.min(.9, U.x + dy * .007)); U.vy = dx * .6; U.vx = dy * .3;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 8) { drag.far = true; eat = true; }
    }
  }, { passive: true });
  addEventListener('pointerdown', e => {
    if (e.button || blocked(e)) return; setPtr(e); if (!hit()) return;
    if (e.pointerType === 'mouse') e.preventDefault();
    drag = { id: e.pointerId, lx: e.clientX, ly: e.clientY, sx: e.clientX, sy: e.clientY, far: false }; root.classList.add('grabbing');
  }, { passive: false });
  const release = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; root.classList.remove('grabbing'); setTimeout(() => eat = false, 0); };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  addEventListener('click', e => { if (eat) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerleave', () => ptr.in = false);

  /* ---------- loop ---------- */
  const sp = (x, v, target, k, c, dt) => v + ((target - x) * k - v * c) * dt;
  let fr = 0, last = performance.now(), t0 = last, sy = scrollY, sv = 0, shown = false, wasNear = true;
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.034, (now - last) / 1000); last = now; if (document.hidden) return;
    measure();
    if (!active || !active.near) { if (wasNear) { renderer.clear(); wasNear = false; } return; }
    wasNear = true;
    const t = (now - t0) / 1000, p = pose();
    if (!born) { if (!window.__go) return; born = true; phone.visible = true; P.x = 0; P.y = -H * 1.05; S = .55; }
    if (p.s !== cur) { prev = cur; prevT = curT; turn += reduced ? 0 : (p.s > cur ? -1 : 1); cur = p.s; mix = 0; tScr = 0; }
    tScr += dt; if (mix < 1) mix = Math.min(1, mix + dt * 2.2);
    const lpN = window.__lp || 0, scrub = (cur === 1 || cur === 3) && !reduced;
    curT = scrub ? .12 + lpN * 2.3 : tScr; const moved = scrub && Math.abs(curT - lastT) > .006;
    const live = cur === 2 && !reduced; if (live && vid.paused) vid.play().catch(() => {}); else if (!live && !vid.paused) vid.pause();
    if ((mix < 1 || (!scrub && tScr < 1.9) || moved || (live && vid.readyState >= 2)) && (fr++ & 1)) { paint(); lastT = curT; }
    sv += ((scrollY - sy) / Math.max(dt, .001) - sv) * .2; sy = scrollY;
    const lean = reduced ? 0 : Math.max(-.35, Math.min(.35, sv * .0002));
    if (!coarse && !drag) { const h = ptr.in && !document.body.classList.contains('locked') && hit(); if (h !== hover) { hover = h; document.body.classList.toggle('can-grab', h); } }
    if (!drag) { U.vy = sp(U.y, U.vy, 0, 16, 3.4, dt); U.y += U.vy * dt; U.vx = sp(U.x, U.vx, 0, 22, 5, dt); U.x += U.vx * dt; }

    const s = active, fit = Math.min(s.h * .8 / PH, s.w * .74 / (PW * 1.3)) * p.k;
    let tx = 0, ty = 0, rx = p.rx + lean + U.x, ry = p.ry + turn * TAU + U.y, rz = p.rz;
    if (!reduced) { ty += Math.sin(t * .9) * .07; rz += Math.sin(t * .6) * .02; rx += Math.sin(t * .7) * .025; }
    if (!reduced) {
      if (s.name === 'disc') { const lp = lpN - .5; ry += lp * 1.25; rx -= lp * .2 + Math.sin(lpN * Math.PI) * .06; ty -= lp * .42; tx += Math.sin(lpN * Math.PI * 2) * .1; rz += lp * .08; }
      else if (s.name === 'hero') { const hp = Math.min(1, Math.max(0, scrollY / innerHeight)); ry += hp * 1.3 + Math.sin(t * .5) * .26; rx += hp * .25 + Math.sin(t * .37) * .05; }
    }
    if (!coarse && ptr.in && !reduced && !drag) { ry += ptr.x * .22; rx -= ptr.y * .14; tx += ptr.x * .08; }
    V.x = sp(P.x, V.x, tx, 70, 14, dt); V.y = sp(P.y, V.y, ty, 70, 14, dt); P.x += V.x * dt; P.y += V.y * dt;
    RV.x = sp(Rt.x, RV.x, rx, 60, 11, dt); RV.y = sp(Rt.y, RV.y, ry, 24, 7.6, dt); RV.z = sp(Rt.z, RV.z, rz, 60, 11, dt);
    Rt.x += RV.x * dt; Rt.y += RV.y * dt; Rt.z += RV.z * dt;
    SV = sp(S, SV, fit * (hover || drag ? 1.03 : 1) * (s.name === 'disc' && !reduced ? .94 + Math.sin(lpN * Math.PI) * .1 : 1), 80, 14, dt); S += SV * dt;
    const open = Math.min(1, Math.max(0, (lpN - .16) / .5)); EXV = sp(EX, EXV, (p.ex || 0) * (reduced ? 1 : open * open * (3 - 2 * open)), 50, 10, dt); EX += EXV * dt; const e = Math.max(0, EX);
    GL += ((p.gl || 0) - GL) * Math.min(1, dt * 4);
    colT.set(p.c); col.lerp(colT, Math.min(1, dt * 5)); bodyMat.color.copy(col);

    phone.position.set(P.x + origin.x, P.y + origin.y, 0); phone.rotation.set(Rt.x, Rt.y, Rt.z); phone.scale.setScalar(S);
    screenG.position.z = e * .7; wire.position.z = FZ + .001 + e * .35; wire.material.opacity = Math.min(1, e * 1.4); wire.visible = e > .01;
    glass.position.z = FZ + .004 + e * 1.3; glassEdge.material.opacity = Math.min(.07, e * .07);
    glow.position.set(phone.position.x, phone.position.y, -2.4); glow.scale.setScalar(S * 10.5); glowMat.uniforms.uA.value = GL; glowMat.uniforms.uT.value = t;
    // orbit lives in the hero only: it opens with the entrance and widens away on scroll
    const hp2 = s.name === 'hero' ? Math.min(1, Math.max(0, scrollY / (innerHeight * .7))) : 1, oOn = s.name === 'hero' && born;
    OV = sp(OS, OV, oOn ? 1 : 0, 26, 8.5, dt); OS += OV * dt; const os = Math.max(0, OS);
    orbit.visible = os > .01;
    if (orbit.visible) {
      const a0 = reduced ? .6 : t * .32 + scrollY * .004;
      orbit.position.copy(phone.position); orbit.position.y -= S * .1; orbit.scale.setScalar(S * (os * (1 + hp2 * .9)));
      orbit.rotation.x = .34 + (reduced ? 0 : Math.sin(t * .4) * .05 + (coarse ? 0 : -ptr.y * .08)); orbit.rotation.z = -.2 + (coarse || reduced ? 0 : ptr.x * .05);
      ring2.rotation.z = -a0 * .6; ringMat.opacity = .22 * os * (1 - hp2); ringHot.opacity = .7 * os * (1 - hp2); floorMat.opacity = .9 * os * (1 - hp2); dustMat.opacity = .7 * os * (1 - hp2); dust.rotation.y = t * .05; beadMats.forEach(m => m.uniforms.uO.value = Math.min(1, os) * (1 - hp2));
      beads.forEach((b, i) => {
        const a = a0 + i * TAU / 3, r = RR; b.position.set(Math.cos(a) * r, Math.sin(t * .7 + i * 2.1) * .06, Math.sin(a) * r); b.rotation.set(t * .3 + i, a, 0); b.visible = hp2 < .95;
        const el = sats[i]; if (!el) return;
        b.getWorldPosition(wv); const depth = Math.sin(a), k = camera.position.z / (camera.position.z - wv.z);
        const lim = Math.max(40, Math.min(active.w / W * cw, cw) / 2 - 58), px = Math.max(-lim, Math.min(lim, (wv.x * k - origin.x) / W * cw)), py = -(wv.y * k - origin.y) / H * ch;
        const o = Math.max(0, Math.min(1, .5 + depth * .75)) * os * (1 - hp2 * 1.6);
        el.style.opacity = Math.max(0, o).toFixed(3); el.style.transform = `translate3d(${px.toFixed(1)}px,${(py - 20 - b.userData.r * S * .5).toFixed(1)}px,0) translate(-50%,-100%) scale(${(.82 + depth * .16).toFixed(3)})`;
      });
    } else sats.forEach(el => { el.style.opacity = 0; });
    renderer.render(scene, camera);
    if (!shown) { shown = true; root.classList.add('gl'); }
  };
  phone.visible = true; try { renderer.compile(scene, camera); } catch (e) {} phone.visible = false;
  window.__sceneReady = true;
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => root.classList.add('gl'));
}
