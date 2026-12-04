/* LifeAid™ — 3D jars (Three.js). Bundled with esbuild into js/jars.min.js */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LatheGeometry, CylinderGeometry, PlaneGeometry,
  SphereGeometry, Vector2, Vector3, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  CanvasTexture, SRGBColorSpace, ACESFilmicToneMapping, PMREMGenerator, DirectionalLight, AmbientLight,
  Raycaster, MathUtils
} from 'three';

class Clock {
  constructor() { this.t0 = performance.now(); this.last = this.t0; }
  getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; return d; }
  getElapsedTime() { return (performance.now() - this.t0) / 1000; }
}
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ------------------------------------------------------------------ */
/* Product data (from the bottle labels)                               */
/* ------------------------------------------------------------------ */
export const PRODUCTS = [
  { id: 'tmq-caps', type: 'jar', name: 'TMQ caps.', sub: 'Met Triphala en Thymoquinone', foot: '90 CAPSULES', icon: 'caps', price: 65.00 },
  { id: 'tmq-serum', type: 'dropper', size: 'small', name: 'TMQ serum.', sub: 'Ultrasound sonificatie serum bij puistjes en onzuiverheden', foot: '30 ML', icon: 'drop', price: 49.95 },
  { id: 'triphala', type: 'jar', name: 'Triphala.', sub: 'Verrijkt met Amla, Beheda en Harada', foot: '90 CAPSULES', icon: 'caps', price: 33.50 },
  { id: 'immutines', type: 'dropper', size: 'tall', name: 'Immutines.', sub: 'Zeewaterconcentraat uit Beringzee bij Alaska', foot: '50 ML', icon: 'drop', price: 19.95 },
  { id: 'silicium', type: 'bottle', name: 'Silicium.', sub: 'Goed voor bindweefsel in de huid en de aanmaak van kraakbeen', foot: '250 ML', icon: 'drop', price: 52.50 },
  { id: 'ecs-balance', type: 'jar', name: 'ECS\nBalance.', sub: 'Op basis van kruidnagel met onder andere caryofylleen en hennepzaadolie', foot: '90 CAPSULES', icon: 'caps', price: 54.50 },
];
const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

/* ------------------------------------------------------------------ */
/* Shared materials                                                    */
/* ------------------------------------------------------------------ */
const glass = () => new MeshPhysicalMaterial({
  color: 0x050505, roughness: 0.07, metalness: 0.0,
  clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1, envMapIntensity: 1.35,
});
const capMat = () => new MeshPhysicalMaterial({
  color: 0x070707, roughness: 0.22, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 1.1,
});
const rubberMat = () => new MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.55, metalness: 0, envMapIntensity: 0.8 });

/* ------------------------------------------------------------------ */
/* Label texture                                                       */
/* ------------------------------------------------------------------ */
function wrapText(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  words.forEach((w) => {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  });
  if (line) lines.push(line);
  return lines;
}

function makeLabel(product, aspect, renderer) {
  const H = 1400; const W = Math.round(H * aspect);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.fillStyle = '#f4f4f2'; g.strokeStyle = '#f4f4f2';
  const m = W * 0.13;                       // left margin
  const u = W / 100;                        // unit
  const tall = aspect < 0.6;

  // logo: filled circle + outline circle
  const ly = H * (tall ? 0.10 : 0.10);
  const lr = u * (tall ? 3.6 : 3.0);
  g.beginPath(); g.arc(m + lr, ly, lr, 0, Math.PI * 2); g.fill();
  g.lineWidth = u * 0.45; g.beginPath(); g.arc(m + lr * 2.1, ly, lr, 0, Math.PI * 2); g.stroke();
  g.font = `500 ${u * (tall ? 5.2 : 4.4)}px "Inter Tight", Arial, sans-serif`;
  g.textBaseline = 'alphabetic';
  g.fillText('LifeAid', m, ly + lr + u * (tall ? 7 : 5.6));
  const lw = g.measureText('LifeAid').width;
  g.font = `500 ${u * 2.2}px "Inter Tight", Arial, sans-serif`;
  g.fillText('TM', m + lw + u * 0.6, ly + lr + u * 2.8);

  // product name
  const nameSize = u * (tall ? 13 : 12.5);
  g.font = `400 ${nameSize}px "Inter Tight", Arial, sans-serif`;
  const nameLines = product.name.split('\n');
  let y = H * (tall ? 0.50 : 0.47) - (nameLines.length - 1) * nameSize * 0.92;
  nameLines.forEach((ln) => { g.fillText(ln, m - u * 0.4, y); y += nameSize * 0.92; });

  // subtitle (mono)
  g.font = `400 ${u * (tall ? 3.9 : 3.2)}px "IBM Plex Mono", monospace`;
  const subLines = wrapText(g, product.sub, W - m * 2);
  y = y - nameSize * 0.92 + u * (tall ? 9 : 7);
  subLines.slice(0, 3).forEach((ln) => { g.fillText(ln, m, y); y += u * (tall ? 5 : 4.2); });

  // footer
  const fy = H * 0.80;
  g.font = `400 ${u * (tall ? 6 : 5.2)}px "Inter Tight", Arial, sans-serif`;
  g.fillText('For those who know', m, fy);
  g.lineWidth = Math.max(2, u * 0.25);
  g.beginPath(); g.moveTo(m, fy + u * 3.4); g.lineTo(W - m, fy + u * 3.4); g.stroke();
  // icon
  const iy = fy + u * 9.4;
  if (product.icon === 'drop') {
    g.beginPath(); g.moveTo(m + u * 1.4, iy - u * 3); g.quadraticCurveTo(m + u * 3.2, iy - u * 0.4, m + u * 1.4, iy + u * 0.6);
    g.quadraticCurveTo(m - u * 0.4, iy - u * 0.4, m + u * 1.4, iy - u * 3); g.fill();
  } else {
    g.save(); g.translate(m + u * 1.6, iy - u * 1.2); g.rotate(-0.8);
    g.beginPath(); g.roundRect(-u * 0.9, -u * 2, u * 1.8, u * 4, u * 0.9); g.fill(); g.restore();
  }
  g.font = `400 ${u * (tall ? 3.8 : 3.2)}px "IBM Plex Mono", monospace`;
  g.fillText(product.foot, m + u * 5, iy);
  g.beginPath(); g.moveTo(m, iy + u * 3.6); g.lineTo(W - m, iy + u * 3.6); g.stroke();

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
// rounded rectangle-ish lathe profile from a list of [r, y, round] corners
function profile(corners, seg = 6) {
  const pts = [];
  corners.forEach(([r, y, rad], i) => {
    if (!rad) { pts.push(new Vector2(r, y)); return; }
    const prev = corners[i - 1]; const next = corners[i + 1];
    const a = new Vector2(prev[0], prev[1]); const b = new Vector2(r, y); const cN = new Vector2(next[0], next[1]);
    const d1 = a.clone().sub(b).normalize().multiplyScalar(rad);
    const d2 = cN.clone().sub(b).normalize().multiplyScalar(rad);
    const p1 = b.clone().add(d1); const p2 = b.clone().add(d2);
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      // quadratic bezier p1 -> b -> p2
      const x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * b.x + t * t * p2.x;
      const yy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * b.y + t * t * p2.y;
      pts.push(new Vector2(x, yy));
    }
  });
  return pts;
}
const lathe = (pts, mat) => new Mesh(new LatheGeometry(pts, 96), mat);

function contactShadow(radius) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)'); grd.addColorStop(0.45, 'rgba(0,0,0,0.22)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new CanvasTexture(c);
  const m = new Mesh(new PlaneGeometry(radius * 3.4, radius * 3.4), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.002; m.renderOrder = -1;
  return m;
}

function labelMesh(r, y0, y1, arcDeg, product, renderer) {
  const theta = MathUtils.degToRad(arcDeg);
  const h = y1 - y0;
  const aspect = (r * theta) / h;
  const tex = makeLabel(product, aspect, renderer);
  const geo = new CylinderGeometry(r * 1.004, r * 1.004, h, 96, 1, true, -theta / 2, theta);
  const mat = new MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, metalness: 0, depthWrite: false });
  const mesh = new Mesh(geo, mat);
  mesh.position.y = y0 + h / 2;
  return mesh;
}

/* ------------------------------------------------------------------ */
/* Models (units: jar radius 0.9)                                      */
/* ------------------------------------------------------------------ */
export function makeProduct(id, renderer) {
  const p = byId[id];
  const g = new Group(); g.name = id; g.userData.product = p;
  let r, h;
  if (p.type === 'jar') {
    r = 0.9; h = 3.5;
    g.add(lathe(profile([[0, 0, 0], [0.86, 0, 0.08], [0.9, 0.1, 0.06], [0.9, 2.6, 0.12], [0.82, 2.78, 0.05], [0.8, 2.86, 0], [0, 2.86, 0]]), glass()));
    g.add(lathe(profile([[0, 2.74, 0], [0.93, 2.74, 0.03], [0.935, 3.38, 0.1], [0.86, 3.5, 0.04], [0, 3.5, 0]]), capMat()));
    g.add(labelMesh(0.9, 0.32, 2.62, 118, p, renderer));
  } else if (p.type === 'dropper') {
    const tall = p.size === 'tall';
    r = 0.5; const bh = tall ? 2.55 : 1.85; h = tall ? 3.67 : 3.47;
    g.add(lathe(profile([[0, 0, 0], [0.47, 0, 0.05], [0.5, 0.06, 0.04], [0.5, bh - 0.22, 0.16], [0.24, bh, 0.04], [0.23, bh + 0.08, 0], [0, bh + 0.08, 0]]), glass()));
    // ribbed collar
    const collarH = tall ? 0.42 : 0.55; const cy = bh - 0.02;
    const ribs = new Group();
    const collar = new Mesh(new CylinderGeometry(0.29, 0.3, collarH, 64), capMat());
    collar.position.y = cy + collarH / 2; ribs.add(collar);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rib = new Mesh(new CylinderGeometry(0.018, 0.018, collarH * 0.9, 6), capMat());
      rib.position.set(Math.sin(a) * 0.3, cy + collarH / 2, Math.cos(a) * 0.3); ribs.add(rib);
    }
    g.add(ribs);
    // rubber bulb
    const top = cy + collarH;
    g.add(lathe(profile([[0, top, 0], [0.2, top, 0.02], [0.2, top + 0.12, 0.02], [0.16, top + 0.2, 0.05], [0.17, h - 0.18, 0.17], [0, h, 0]]), rubberMat()));
    g.add(labelMesh(0.5, 0.18, bh - 0.32, 128, p, renderer));
  } else {
    r = 0.9; h = 4.14;
    g.add(lathe(profile([[0, 0, 0], [0.86, 0, 0.08], [0.9, 0.1, 0.06], [0.9, 2.55, 0.55], [0.34, 3.45, 0.06], [0.32, 3.62, 0], [0, 3.62, 0]], 10), glass()));
    g.add(lathe(profile([[0, 3.56, 0], [0.4, 3.56, 0.02], [0.41, 4.06, 0.06], [0.36, 4.14, 0.02], [0, 4.14, 0]]), capMat()));
    g.add(labelMesh(0.9, 0.3, 2.45, 118, p, renderer));
  }
  g.add(contactShadow(r));
  g.userData.height = h; g.userData.radius = r;
  return g;
}

/* ------------------------------------------------------------------ */
/* Stage                                                               */
/* ------------------------------------------------------------------ */
function createStage(canvas, { fov = 28, exposure = 1.0, envIntensity = 1 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = envIntensity;
  const camera = new PerspectiveCamera(fov, 1, 0.1, 200);
  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(-4, 6, 6); scene.add(key);
  const rimL = new DirectionalLight(0xffffff, 2.2); rimL.position.set(-6, 3, -4); scene.add(rimL);
  const rimR = new DirectionalLight(0xffffff, 1.6); rimR.position.set(6, 2, -3); scene.add(rimR);
  scene.add(new AmbientLight(0xffffff, 0.15));

  let visible = true;
  const resize = () => {
    const w = canvas.clientWidth; const hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '200px' }).observe(canvas);
  return { renderer, scene, camera, resize, isVisible: () => visible };
}

const smooth = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(Math.max(t, 0), 1);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ------------------------------------------------------------------ */
/* 1. Hero: product switcher, drag to rotate                           */
/* ------------------------------------------------------------------ */
function initHero(canvas) {
  const st = createStage(canvas, { fov: 24, exposure: 1.08 });
  const cache = {};
  const get = (id) => {
    if (!cache[id]) { const g = makeProduct(id, st.renderer); g.position.y = -g.userData.height / 2; cache[id] = g; }
    return cache[id];
  };
  const pivot = new Group(); st.scene.add(pivot);
  st.camera.position.set(0, 0.6, 14.6); st.camera.lookAt(0, 0.1, 0);

  let current = get('tmq-caps'); pivot.add(current);
  let queued = null; let phase = 'in'; let pt = reduceMotion ? 1 : 0; // phase: 'in' | 'idle' | 'out'
  let rotY = -0.35, vel = 0, dragging = false, lastX = 0, tiltX = 0, targetTilt = 0;

  const show = (id) => {
    if (cache[id] === current && phase !== 'out') return;
    queued = id;
    if (phase !== 'out') { phase = 'out'; pt = 0; }
  };

  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-grab'); });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    targetTilt = ((e.clientY - r.top) / r.height - 0.5) * 0.22;
    if (!dragging) return;
    const dx = e.clientX - lastX; lastX = e.clientX;
    vel = dx * 0.0045; rotY += dx * 0.009;
  });
  const up = () => { dragging = false; canvas.classList.remove('is-grab'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  const clock = new Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!st.isVisible()) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const loaded = document.body.classList.contains('is-loaded');
    if (phase === 'in' && loaded) { pt = Math.min(1, pt + dt / (reduceMotion ? 0.01 : 1.6)); if (pt >= 1) phase = 'idle'; }
    if (phase === 'out') {
      pt = Math.min(1, pt + dt / 0.45);
      if (pt >= 1) { pivot.remove(current); current = get(queued); pivot.add(current); queued = null; phase = 'in'; pt = 0; }
    }
    if (!dragging) { vel += ((reduceMotion ? 0 : 0.0035) - vel) * 0.03; rotY += vel; }
    tiltX += (targetTilt - tiltX) * 0.05;
    let y = 0, extra = 0, s = 1;
    if (phase === 'in') { const e = smooth(pt); y = (1 - e) * -2.6; extra = (1 - e) * 2.2; s = 0.85 + e * 0.15; }
    if (phase === 'out') { const e = pt * pt; y = e * 2.4; extra = -e * 1.6; s = 1 - e * 0.15; }
    pivot.position.y = y; pivot.rotation.y = rotY + extra; pivot.rotation.x = tiltX; pivot.scale.setScalar(s);
    st.renderer.render(st.scene, st.camera);
  };
  loop();
  // warm up the other models after the intro so switching is instant
  setTimeout(() => PRODUCTS.forEach((p) => get(p.id)), 2500);
  return { show };
}

/* ------------------------------------------------------------------ */
/* 2. Scroll scene: six jars, three formations                         */
/* ------------------------------------------------------------------ */
function initSteps(canvas, section) {
  const st = createStage(canvas, { fov: 26, exposure: 1.0 });
  const order = ['silicium', 'tmq-serum', 'triphala', 'tmq-caps', 'immutines', 'ecs-balance'];
  const jars = order.map((id) => { const j = makeProduct(id, st.renderer); st.scene.add(j); return j; });
  st.camera.position.set(0, 2.8, 21); st.camera.lookAt(0, 1.05, 0);

  // Formation A — "Zes formules": spaced row, gentle arc
  const A = order.map((_, i) => ({ x: (i - 2.5) * 2.75, z: -Math.abs(i - 2.5) * 0.6, s: 1, ry: 0 }));
  // Formation B — "Eigen onderzoek": TMQ caps hero, others orbit behind
  const B = order.map((id, i) => id === 'tmq-caps'
    ? { x: 0, z: 3.2, s: 1.12, ry: 0 }
    : { x: [-7.5, -4.6, 4.6, 7.5, 0][[0, 1, 2, 4, 5].indexOf(i)] ?? 0, z: -7, s: 0.9, ry: 0 });
  // Formation C — "Eén filosofie": tight lineup like the collection photo
  const cx = [-4.6, -2.9, -1.2, 0.9, 2.6, 4.3].map((v) => v * 1.05);
  const C = order.map((_, i) => ({ x: cx[i], z: i % 2 ? -0.4 : 0.3, s: 1.05, ry: 0 }));
  const forms = [A, B, C];

  let progress = 0; let smoothP = 0;
  const update = () => {
    const r = section.getBoundingClientRect();
    const total = section.offsetHeight - innerHeight;
    progress = clamp01(-r.top / total);
  };
  addEventListener('scroll', update, { passive: true }); addEventListener('resize', update); update();

  const clock = new Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!st.isVisible()) return;
    const t = clock.getElapsedTime();
    smoothP += (progress - smoothP) * 0.08;
    // segment 0..1 => A->B, 1..2 => B->C
    const seg = smoothP * 2;
    const i0 = Math.min(Math.floor(seg), 1); const k = smooth(clamp01(seg - i0));
    const F0 = forms[i0], F1 = forms[i0 + 1];
    jars.forEach((j, i) => {
      const a = F0[i], b = F1[i];
      j.position.x = MathUtils.lerp(a.x, b.x, k);
      j.position.z = MathUtils.lerp(a.z, b.z, k);
      const s = MathUtils.lerp(a.s, b.s, k); j.scale.setScalar(s);
      const idle = reduceMotion ? 0 : Math.sin(t * 0.6 + i) * 0.25;
      const hero = order[i] === 'tmq-caps';
      // TMQ caps turns a full revolution through formation B
      const spin = hero ? smooth(clamp01(smoothP * 2 - 0.5)) * Math.PI * 2 : 0;
      j.rotation.y = idle * (1 - (hero ? smooth(clamp01(seg)) : 0)) + spin;
      j.position.y = reduceMotion ? 0 : Math.sin(t * 0.9 + i * 1.3) * 0.05;
    });
    st.renderer.render(st.scene, st.camera);
  };
  loop();
}

/* ------------------------------------------------------------------ */
/* 3. Composer: click products, they drop onto the plinth             */
/* ------------------------------------------------------------------ */
function initComposer(canvas, ui) {
  const st = createStage(canvas, { fov: 26, exposure: 1.0 });
  st.camera.position.set(0, 4.2, 20); st.camera.lookAt(0, 1.6, 0);
  const items = []; const MAX = 7; const SP = 2.35;
  const ray = new Raycaster(); const mouse = new Vector2();

  const layout = () => items.forEach((it, i) => { it.tx = (i - (items.length - 1) / 2) * SP; });
  const emit = () => ui.onChange(items.map((it) => it.obj.userData.product));

  const add = (id) => {
    if (items.length >= MAX) { ui.onFull && ui.onFull(); return; }
    const obj = makeProduct(id, st.renderer);
    obj.position.set(0, 9, 0); obj.rotation.y = (Math.random() - 0.5) * 1.2;
    st.scene.add(obj);
    const it = { obj, tx: 0, born: performance.now(), vy: 0, y: 9, ry: obj.rotation.y };
    items.push(it); layout();
    it.obj.position.x = it.tx; emit();
  };
  const remove = (obj) => {
    const idx = items.findIndex((it) => it.obj === obj); if (idx < 0) return;
    const [it] = items.splice(idx, 1);
    it.leaving = performance.now(); leaving.push(it); layout(); emit();
  };
  const clear = () => { [...items].forEach((it) => remove(it.obj)); };
  const leaving = [];

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, st.camera);
    const hit = ray.intersectObjects(items.map((it) => it.obj), true)[0];
    if (hit) { let o = hit.object; while (o.parent && !o.userData.product) o = o.parent; remove(o); }
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, st.camera);
    const hit = ray.intersectObjects(items.map((it) => it.obj), true)[0];
    canvas.style.cursor = hit ? 'pointer' : 'default';
    items.forEach((it) => { it.hover = false; });
    if (hit) { let o = hit.object; while (o.parent && !o.userData.product) o = o.parent; const it = items.find((x) => x.obj === o); if (it) it.hover = true; }
  });

  const clock = new Clock();
  const loop = () => {
    requestAnimationFrame(loop);
    if (!st.isVisible()) return;
    const dt = Math.min(clock.getDelta(), 0.033);
    items.forEach((it) => {
      // gravity + bounce
      it.vy -= 38 * dt; it.y += it.vy * dt;
      if (it.y < 0) { it.y = 0; it.vy = Math.abs(it.vy) > 2 ? -it.vy * 0.32 : 0; }
      it.obj.position.y = it.y + (it.hover ? 0.25 : 0);
      it.obj.position.x += (it.tx - it.obj.position.x) * 0.12;
      it.ry += ((it.hover ? 0.6 : 0) - it.ry) * 0.06;
      it.obj.rotation.y = it.ry;
    });
    for (let i = leaving.length - 1; i >= 0; i--) {
      const it = leaving[i]; const k = (performance.now() - it.leaving) / 450;
      it.obj.position.y += 0.35; it.obj.rotation.y += 0.15; it.obj.scale.setScalar(Math.max(0.01, 1 - k));
      if (k >= 1) { st.scene.remove(it.obj); leaving.splice(i, 1); }
    }
    st.renderer.render(st.scene, st.camera);
  };
  loop();
  return { add, clear };
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
async function boot() {
  try {
    await Promise.all([
      document.fonts.load('400 120px "Inter Tight"'),
      document.fonts.load('500 60px "Inter Tight"'),
      document.fonts.load('400 40px "IBM Plex Mono"'),
    ]);
  } catch (e) { /* fall back to system fonts */ }

  const hero = document.querySelector('[data-gl-hero]');
  if (hero) window.LifeAidHero = initHero(hero);
  const steps = document.querySelector('[data-gl-steps]');
  if (steps) initSteps(steps, steps.closest('[data-steps]'));
  const comp = document.querySelector('[data-gl-composer]');
  if (comp) {
    const api = initComposer(comp, {
      onChange: (list) => window.dispatchEvent(new CustomEvent('composer:change', { detail: list })),
      onFull: () => window.dispatchEvent(new CustomEvent('composer:full')),
    });
    window.LifeAidComposer = api;
    // drop a starter set the first time the composer comes into view
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      ['triphala', 'tmq-caps', 'tmq-serum'].forEach((id, i) => setTimeout(() => api.add(id), 300 + i * 380));
    }, { threshold: 0.4 }).observe(comp);
  }
  document.documentElement.classList.add('gl-ready');
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
if (hasWebGL()) boot(); else document.documentElement.classList.add('no-gl');
