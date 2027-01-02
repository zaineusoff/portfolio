// The Zain El mark as one 3D medallion: a polished black disc carrying three Jawi letters.
// It opens the page, comes apart into zai, ya and nun for the three disciplines, and closes the page whole.
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';

const root = document.documentElement, canvas = document.getElementById('gl');
const coarse = matchMedia('(hover: none)').matches, small = matchMedia('(max-width:860px)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

const DOT = (x, y, r, R) => `M${x} ${y - r}A${R} ${R} 0 0 1 ${x + r} ${y}A${R} ${R} 0 0 1 ${x} ${y + r}A${R} ${R} 0 0 1 ${x - r} ${y}A${R} ${R} 0 0 1 ${x} ${y - r}Z`;
const BODY = 'M60 16.077C49 48 45 82 45 116V160A26.5 26.5 0 0 0 98 160V124C98 105 107 96.5 120 93C130 90.3 135 84 137 74C141.4 52 154 32 176 15.868C173.6 40 174 60 174 82V112A22 22 0 0 1 152 134C142.5 134 138 140 138 150V160A113.962 113.962 0 0 1 106 239.181A120 120 0 0 1 60 16.077Z';
const ZAI = 'M190 126C190 103 206 87 232.41 78A120 120 0 0 1 140 238.322A86.343 86.343 0 0 0 190 160Z' + DOT(204, 52, 17, 51);
const YA = 'M120 93C130 90.3 135 84 137 74C141.4 52 154 32 176 15.868C173.6 40 174 60 174 82V112A22 22 0 0 1 152 134C142.5 134 138 140 138 150Z' + DOT(164, 153, 12.5, 37.5) + DOT(164, 183, 12.5, 37.5);
const NUN = 'M60 16.077C49 48 45 82 45 116V160A26.5 26.5 0 0 0 98 160V124C98 105 107 96.5 120 93L138 150V160A113.962 113.962 0 0 1 106 239.181A120 120 0 0 1 60 16.077Z' + DOT(71.5, 112, 17, 51);

let renderer = null;
if (root.classList.contains('pin')) try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) {}
if (renderer) init(); else window.__sceneReady = true;

function init() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 60); camera.position.z = 12;

  // a photographer's black studio: two long strip lights and an overhead panel, so edges read on black and on white
  const studio = new THREE.Scene(); studio.background = new THREE.Color(0x0b0b0b);
  const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m); };
  panel(1.6, 9, -7, 1, 3, 9); panel(.7, 9, 7.5, 0, 1, 12); panel(9, 2, 0, 8, 2, 5); panel(5, .8, 1, -7, 4, 3); panel(3, 3, 3.5, 4, 8, .9);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, .015).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 7); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, .5));

  const S = 1 / 168, loader = new SVGLoader();
  const solid = (d, depth, bevel) => {
    const shapes = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths.flatMap(p => SVGLoader.createShapes(p));
    const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .8, bevelOffset: -bevel * .8, bevelSegments: coarse ? 3 : 5, curveSegments: coarse ? 20 : 32 });
    g.translate(-120, -120, 0); g.scale(S, -S, S);
    // the y flip turns the faces inside out; swap two corners of every triangle to turn them back
    for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const o = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = o; }
    g.computeVertexNormals(); return g;
  };

  const coin = new THREE.Group(); scene.add(coin);
  const T = .075, E = .03, prof = [[0, -T], [1 - E, -T]];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI / 2; prof.push([1 - E + Math.cos(a) * E, -T + E + Math.sin(a) * E]); }
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; prof.push([1 - E + Math.cos(a) * E, T - E + Math.sin(a) * E]); }
  prof.push([0, T]);
  const discG = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), coarse ? 96 : 160); discG.rotateX(Math.PI / 2);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x050505, metalness: .1, roughness: .3, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .6 });
  const disc = new THREE.Mesh(discG, black); coin.add(disc);

  const ceramic = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: .36, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: .55 });
  const D = 15, B = 3.2, whole = new THREE.Mesh(solid(BODY + ZAI + DOT(71.5, 112, 17, 51) + DOT(164, 153, 12.5, 37.5) + DOT(164, 183, 12.5, 37.5), D, B), ceramic());
  whole.position.z = T; coin.add(whole);
  const back = whole.clone(); back.rotation.y = Math.PI; back.position.z = -T; coin.add(back);
  // letters in reading order, right to left: zai, ya, nun. `c` is each letter's own centre, `out` where it moves when the word opens
  const letters = [[ZAI, [.5, .05], [.3, .06]], [YA, [.22, .25], [.03, .2]], [NUN, [-.28, -.05], [-.26, -.06]]].map(([d, c, out]) => { const m = new THREE.Mesh(solid(d, D, B), ceramic()); m.position.z = T; m.visible = false; coin.add(m); return { m, c, out, z: 0, zv: 0, o: 0, ov: 0, t: 1 }; });

  // soft shadow, only visible where the ground is white
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const x = sc.getContext('2d'), g = x.createRadialGradient(64, 64, 20, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); scene.add(shade);

  let cw = 0, ch = 0, H = 1, W = 1;
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w === cw && h === ch) return; cw = w; ch = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); H = 2 * camera.position.z * Math.tan(camera.fov * Math.PI / 360); W = H * camera.aspect; };
  resize(); addEventListener('resize', resize);

  // poses: x, y from the centre of the pinned screen and r, all in px terms of vw/vh; rx, ry, rz in radians; open 0..1; act = letter in front
  const wide = [
    { x: 0, y: 0, r: 'hero', rx: .08, ry: -.22, rz: 0, open: 0, act: -1 },
    { x: 22, y: 0, r: 34, rx: -.12, ry: -.42, rz: 0, open: 1, act: -1 },
    { x: 18, y: 5, r: 41, rx: .1, ry: -.5, rz: .05, open: .35, act: 0 },
    { x: -26, y: 2, r: 41, rx: -.08, ry: .5, rz: -.06, open: .35, act: 1 },
    { x: 20, y: 9, r: 40, rx: .22, ry: -.4, rz: .08, open: .35, act: 2 }];
  const tall = [
    { x: 0, y: 0, r: 'hero', rx: .08, ry: -.18, rz: 0, open: 0, act: -1 },
    { x: 0, y: 19, r: 20, rx: -.1, ry: -.35, rz: 0, open: 1, act: -1 },
    { x: -12, y: 22, r: 19, rx: .08, ry: -.35, rz: .05, open: .35, act: 0 },
    { x: -20, y: 20, r: 19, rx: -.05, ry: .4, rz: -.06, open: .35, act: 1 },
    { x: -14, y: 22, r: 19, rx: .15, ry: -.35, rz: .08, open: .35, act: 2 }];

  const endEl = document.getElementById('endstage'), track = document.getElementById('track'), box = track.querySelector('.pinbox'), tags = [...document.querySelectorAll('.lt')];
  const ptr = { x: 0, y: 0 }, tilt = { x: 0, y: 0 }; let spin = 0, sv = 0, drag = null;
  if (!coarse) addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  // drag sideways to spin it
  const down = e => { if (e.target.closest('a,button,input')) return; drag = e.clientX; };
  [box, endEl].forEach(el => { el.style.touchAction = 'pan-y'; el.addEventListener('pointerdown', down); });
  addEventListener('pointermove', e => { if (drag === null) return; sv = (e.clientX - drag) * .011; spin += sv; drag = e.clientX; }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { drag = null; }));

  const v3 = new THREE.Vector3(), dim = new THREE.Color(0x3c3c3c), lit = new THREE.Color(0xffffff);
  const still = box.querySelector('.still'), heroR = () => still.offsetWidth / 2; // sized in the stylesheet
  let clock = performance.now(), enter = 0, first = true, was = false;
  const P = { q: 0 };
  const frame = now => {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - clock) / 1000); clock = now;
    const er = endEl.getBoundingClientRect(), tr = track.getBoundingClientRect(), vh = innerHeight, inTrack = tr.bottom > 0, inEnd = er.top < vh && er.bottom > 0;
    if (document.hidden || (!inTrack && !inEnd)) { if (was) { renderer.clear(); was = false; } return; }
    was = true;
    const q = window.__q || { i: 0, f: 0, m: 0 }, set = small.matches ? tall : wide, t = now / 1000;
    const host = inTrack ? box : endEl; if (canvas.parentNode !== host) host.appendChild(canvas); resize();
    const bh = box.offsetHeight, px = W / cw; // world units per css pixel
    if (window.__go) enter += (1 - enter) * (1 - Math.exp(-dt * 2.6));
    let cx, cy, R, rx, ry, rz, open, act = -1;
    if (inTrack) {
      const goal = q.i + q.m; P.q += (goal - P.q) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - P.q) > 2) P.q = goal;
      const i = Math.min(4, Math.floor(P.q + 1e-4)), k = clamp(P.q - i), a = set[i], b = set[Math.min(4, i + 1)], rad = p => p.r === 'hero' ? heroR() : p.r / 100 * (small.matches ? Math.min(bh, cw * 2) : Math.min(bh, cw * .66));
      cx = cw / 2 + lerp(a.x, b.x, k) / 100 * cw; cy = bh / 2 - lerp(a.y, b.y, k) / 100 * bh - (small.matches ? lerp(i === 0 ? 3 : 0, 0, k) / 100 * bh : 0);
      R = lerp(rad(a), rad(b), k) * (1 - Math.sin(k * Math.PI) * .1);
      rx = lerp(a.rx, b.rx, k); rz = lerp(a.rz, b.rz, k);
      ry = lerp(a.ry, b.ry, k) + (i + k) * TAU + (q.i > 1 ? (q.f - .4) * .5 * (1 - q.m) : 0);
      open = lerp(a.open, b.open, k); act = k > .55 ? b.act : a.act;
    } else {
      cx = cw / 2; cy = ch * (small.matches ? .42 : .5); R = Math.min(er.width * .36, er.height * .34);
      rx = .1; ry = -.3 + clamp(er.top / vh) * 3.2; rz = 0; open = 0;
    }
    tilt.x += ((ptr.y * .16) - tilt.x) * Math.min(1, dt * 5); tilt.y += ((ptr.x * .3) - tilt.y) * Math.min(1, dt * 5);
    if (drag === null) { spin += sv; sv *= Math.exp(-dt * 2.2); if (Math.abs(sv) < .004) spin += (Math.round(spin / TAU) * TAU - spin) * Math.min(1, dt * 2); }
    coin.position.set((cx - cw / 2) * px, -(cy - ch / 2) * px + Math.sin(t * .9) * .03, 0);
    coin.rotation.set(rx + tilt.x + Math.sin(t * .6) * .03, ry + tilt.y + spin + Math.sin(t * .45) * .09 - (1 - enter) * 2.4, rz);
    coin.scale.setScalar(R * px);
    const split = open > .004 || letters.some(l => l.o > .004 || l.z > .004);
    whole.visible = !split;
    letters.forEach((l, n) => {
      const on = act === n, gz = open * (act < 0 ? .3 + n * .1 : on ? .5 : .02), go = open * (act < 0 ? 1 : 0);
      l.z += (gz - l.z) * Math.min(1, dt * 6); l.o += (go - l.o) * Math.min(1, dt * 6); l.t += ((act < 0 || on ? 1 : 0) - l.t) * Math.min(1, dt * 6);
      l.m.visible = split; l.m.position.set(l.out[0] * l.o, l.out[1] * l.o, T + l.z); l.m.material.color.copy(dim).lerp(lit, l.t);
    });
    shade.position.set(coin.position.x + .12 * R * px, coin.position.y - .2 * R * px, -2); shade.scale.setScalar(R * px * (12 + 2) / 12);
    renderer.render(scene, camera);
    if (q.i === 1 && inTrack) { coin.updateMatrixWorld(); tags.forEach((el, n) => { const l = letters[n]; v3.set([.78, .25, -.55][n], [-.62, 1.03, -.98][n], T + l.z + .1).applyMatrix4(coin.matrixWorld).project(camera); const w = el.offsetWidth / 2; el.style.transform = `translate(${clamp((v3.x + 1) / 2 * cw - w, 12, cw - w * 2 - 12).toFixed(1)}px,${((1 - v3.y) / 2 * ch - 20).toFixed(1)}px)`; }); }
    if (first) { first = false; root.classList.add('gl'); window.__sceneReady = true; }
  };
  requestAnimationFrame(frame);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('gl'); });
  canvas.addEventListener('webglcontextrestored', () => root.classList.add('gl'));
}
