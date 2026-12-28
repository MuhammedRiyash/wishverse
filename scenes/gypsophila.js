// Golden gypsophila (baby's breath): a stem grows, branches split, thousands of tiny flowers open bottom-up,
// one warm golden light, a glossy black mirror floor, rising pollen and a slow 360° turn.
// Based on "Golden gypsophila" by @arpita_techai.
import { boot, THREE, Q, photoMorph } from '/assets/core.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const ctx = boot({
  eyebrow: 'baby’s breath in golden light', title: 'Soft, golden, and a little like you',
  accent: '#ffc98a', accent2: '#f6b8cf', background: '#000000', fov: 35, camera: [0, 1.6, 6.2], target: [0, 1.5, 0],
  bloom: [0.55, 0.5, 0.75], exposure: 1.1, revealAt: 9, cardTop: true, minDistance: 2.5, maxDistance: 14,
  defaultMsg: 'Everlasting love, in a thousand tiny flowers.', shareText: 'Golden flowers, for you 🌼',
  photoHint: 'floats in the golden light',
});
const { scene, camera, controls } = ctx;

const FLOWER_COLOURS = [0xffffff, 0xfff4f8, 0xf6b8cf, 0xf09ab8, 0xc9a8f0, 0xb08ee8];
const STEM_HEIGHT = 2.2, BRANCHES = Math.floor(34 * Math.max(0.6, Q)), FLOWERS_PER_TIP = Math.floor(34 * Q), GROW_TIME = 4.5, BLOOM_TIME = 3.0;

const sun = new THREE.DirectionalLight(0xffc98a, 2.6); sun.position.set(-5, 2.5, 1.5); scene.add(sun);
scene.add(new THREE.HemisphereLight(0xb8b0e0, 0x000000, 0.55));
const mirror = new Reflector(new THREE.CircleGeometry(8, 64), { textureWidth: innerWidth * Math.min(1, Q), textureHeight: innerHeight * Math.min(1, Q), color: 0x777777 });
mirror.rotation.x = -Math.PI / 2; scene.add(mirror);
const veil = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }));
veil.rotation.x = -Math.PI / 2; veil.position.y = 0.002; scene.add(veil);

const plant = new THREE.Group(); scene.add(plant);
const stemMat = new THREE.MeshStandardMaterial({ color: 0x5f8f4a, roughness: 0.6 });
const growing = [];
function tube(points, radius, start, dur) {
  const path = new THREE.CatmullRomCurve3(points), geo = new THREE.TubeGeometry(path, 40, radius, 6, false);
  const mesh = new THREE.Mesh(geo, stemMat); geo.setDrawRange(0, 0); plant.add(mesh);
  growing.push({ geo, start, dur, total: geo.index.count }); return path;
}
const stem = tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, STEM_HEIGHT * 0.5, 0.02), new THREE.Vector3(-0.02, STEM_HEIGHT, 0)], 0.018, 0, GROW_TIME * 0.45);
const petal = new THREE.Shape(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 2, r = 0.5 + 0.5 * Math.abs(Math.cos(a * 2.5)); petal.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
const flowerGeo = new THREE.ShapeGeometry(petal); flowerGeo.scale(0.026, 0.026, 0.026);
const flowers = [], tips = [];
for (let b = 0; b < BRANCHES; b++) {
  const u = b / (BRANCHES - 1), y = STEM_HEIGHT * (0.45 + 0.5 * u), ang = b * 2.399;
  const len = 0.9 * (1 - u * 0.55) * (0.8 + Math.random() * 0.4), dir = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang));
  const p0 = stem.getPoint(y / STEM_HEIGHT), start = GROW_TIME * (0.3 + 0.5 * u);
  const p1 = p0.clone().addScaledVector(dir, len * 0.5).add(new THREE.Vector3(0, len * 0.55, 0));
  const p2 = p0.clone().addScaledVector(dir, len).add(new THREE.Vector3(0, len * 0.75, 0));
  tube([p0, p1, p2], 0.007, start, GROW_TIME * 0.3);
  for (let k = 0; k < 5; k++) {
    const tip = p2.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.35, Math.random() * 0.25, (Math.random() - 0.5) * 0.35));
    tube([p1.clone().lerp(p2, 0.6), tip], 0.0035, start + GROW_TIME * 0.25, GROW_TIME * 0.15); tips.push(tip);
  }
}
for (const tip of tips) for (let f = 0; f < FLOWERS_PER_TIP; f++) {
  const p = tip.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * 0.13));
  flowers.push({ p, open: GROW_TIME + BLOOM_TIME * (p.y / (STEM_HEIGHT * 1.9)) + Math.random() * 0.5, s: 0.7 + Math.random() * 0.6,
    rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), c: FLOWER_COLOURS[Math.floor(Math.random() * FLOWER_COLOURS.length)] });
}
const bloomMesh = new THREE.InstancedMesh(flowerGeo, new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, emissive: 0x1a1420, emissiveIntensity: 0.5 }), flowers.length);
flowers.forEach((f, i) => bloomMesh.setColorAt(i, new THREE.Color(f.c))); plant.add(bloomMesh);

const NP = 400, pollenPos = new Float32Array(NP * 3), pollen = [];
for (let i = 0; i < NP; i++) pollen.push({ x: -0.9 + Math.random() * 0.8, y: 1.6 + Math.random() * 1.6, z: (Math.random() - 0.5) * 1.2, v: 0.1 + Math.random() * 0.25, life: 2 + Math.random() * 3, born: Math.random() * 5 });
const pollenGeo = new THREE.BufferGeometry(); pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
const dot = document.createElement('canvas'); dot.width = dot.height = 32; const dx = dot.getContext('2d'), dgr = dx.createRadialGradient(16, 16, 0, 16, 16, 16);
dgr.addColorStop(0, 'rgba(255,220,150,1)'); dgr.addColorStop(1, 'rgba(255,170,60,0)'); dx.fillStyle = dgr; dx.fillRect(0, 0, 32, 32);
const pollenMat = new THREE.PointsMaterial({ size: 0.04, map: new THREE.CanvasTexture(dot), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const pollenPts = new THREE.Points(pollenGeo, pollenMat); pollenPts.frustumCulled = false; scene.add(pollenPts);

photoMorph(ctx, { position: [0, 3.55, 0], width: 1.2, at: 8, dur: 2.5, count: 4500, size: 0.03, spread: 5 });

const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3();
ctx.onReplay(() => (plant.rotation.y = 0));
ctx.onFrame((t, dt) => {
  for (const g of growing) { const k = Math.min(1, Math.max(0, (t - g.start) / g.dur)); g.geo.setDrawRange(0, Math.floor(g.total * k / 6) * 6); }
  flowers.forEach((f, i) => { const k = Math.min(1, Math.max(0, (t - f.open) / 0.6)), s = f.s * (k <= 0 ? 0.0001 : 1 - Math.pow(1 - k, 3));
    q.setFromEuler(f.rot); m.compose(f.p, q, one.set(s, s, s)); bloomMesh.setMatrixAt(i, m); });
  bloomMesh.instanceMatrix.needsUpdate = true;
  const done = GROW_TIME + BLOOM_TIME;
  if (t > done) plant.rotation.y += dt * 0.24;
  pollenMat.opacity = Math.min(0.9, Math.max(0, (t - done + 0.5) / 1.5));
  pollen.forEach((p, i) => { const a = ((t - p.born) % p.life + p.life) % p.life; pollenPos.set([p.x + Math.sin(a * 2 + i) * 0.05, p.y + a * p.v, p.z], i * 3); });
  pollenGeo.attributes.position.needsUpdate = true;
  if (!ctx.manual && t > done) { const a = (t - done) * 0.05; camera.position.set(Math.sin(a) * 6.2, 1.6 + 0.6 * Math.min(1, (t - done) / 6), Math.cos(a) * 6.2); controls.target.set(0, 1.8, 0); }
});
