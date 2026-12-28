// New Year: a city skyline at midnight. Particles count down 3, 2, 1, burst into the new year,
// and the sky fills with fireworks (tap anywhere to launch your own).
import { boot, THREE, P, Q, ss, stars, fireworks, textPoints, morphPoints, photoMorph } from '/assets/core.js';

const now = new Date(), asked = new URLSearchParams(location.search).get('year');
const validYear = (y) => /^\d{4}$/.test(y ?? '') && +y >= 1900 && +y <= 2999;
const YEAR = validYear(asked) ? +asked : now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
const ctx = boot({
  fields: [{ name: 'year', label: 'Year', max: 4, inputmode: 'numeric', placeholder: String(YEAR), reload: true, valid: (y) => !y || validYear(y), invalidText: 'Enter a year like 2027' }],
  eyebrow: 'midnight · ' + YEAR, title: `Happy New Year ${YEAR}`,
  accent: '#ffd166', accent2: '#7cc6ff', background: '#03040c', fov: 50, camera: [0, 6, 34], target: [0, 9, 0], bloom: [0.75, 0.5, 0.35],
  revealAt: 9, greeting: (n) => `To ${n}, here’s to a year as bright as you.`,
  defaultMsg: 'New year, same us, bigger dreams. Cheers to every moment ahead!', shareText: `Happy New Year ${YEAR} 🎆`,
  hint: 'tap the sky to launch fireworks', photoHint: 'shines over the city',
});
const { scene, camera, controls, canvas } = ctx;
controls.enableRotate = false; controls.enableZoom = false;
const sky = stars(scene, 2500, 180, 0.15);

// skyline: instanced towers with glowing windows
{
  const N = 140, geo = new THREE.BoxGeometry(1, 1, 1);
  const winTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#05060f'; x.fillRect(0, 0, 32, 64);
    for (let y = 2; y < 64; y += 6) for (let i = 2; i < 32; i += 6) if (Math.random() < 0.45) { x.fillStyle = Math.random() < 0.8 ? '#ffd58a' : '#9fd3ff'; x.fillRect(i, y, 3, 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; return t; })();
  const mat = new THREE.MeshBasicMaterial({ map: winTex, color: 0xb0b0c0 });
  const towers = new THREE.InstancedMesh(geo, mat, N), m = new THREE.Matrix4();
  for (let i = 0; i < N; i++) {
    const row = i % 3, x = (Math.random() - 0.5) * 120, h = 3 + Math.random() ** 2 * (row === 0 ? 14 : 22), w = 2 + Math.random() * 3;
    m.compose(new THREE.Vector3(x, h / 2 - 1, -6 - row * 9 - Math.random() * 4), new THREE.Quaternion(), new THREE.Vector3(w, h, w)); towers.setMatrixAt(i, m);
  }
  scene.add(towers);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 80), new THREE.MeshBasicMaterial({ color: 0x050713 })); water.rotation.x = -Math.PI / 2; water.position.set(0, -1, 20); scene.add(water);
}

const fw = fireworks(scene, { pool: 80000, size: 0.22, gravity: 1.6 });
ctx.onResize = () => fw.resize();
const PAL = [[0xffd166, 0xffffff], [0xff4d6d, 0xffb3c1], [0x7cc6ff, 0xffffff], [0xb983ff, 0xffd166], [0x5df2a0, 0xe0fff0], [0xff9f1c, 0xffd166]];
const fire = (x, y, shape) => fw.launch(new THREE.Vector3(x * 0.4, -1, 4), new THREE.Vector3(x, y, (Math.random() - 0.5) * 6), PAL[(Math.random() * PAL.length) | 0], { n: 1100, speed: 5.5 + Math.random() * 2, shape, flight: 1.1 + Math.random() * 0.5 });

// countdown + year in particles
const texts = [];
(async () => {
  for (const [s, at] of [['3', 1.2], ['2', 2.4], ['1', 3.6], [String(YEAR), 5.0]]) {
    const big = s.length > 1;
    const { points } = await textPoints(s, { font: `700 ${big ? 200 : 260}px Fraunces, serif`, width: big ? 26 : 7, step: 3, maxPoints: 16000 * Q, jitter: 0.12 });
    for (let i = 1; i < points.length; i += 3) points[i] += 13;
    const p = morphPoints(scene, points, { colours: big ? [0xffd166, 0xfff1c1, 0xffb347, 0xffffff] : [0xffffff, 0x9fd3ff], size: big ? 0.13 : 0.16, spread: 14,
      from: () => new THREE.Vector3((Math.random() - 0.5) * 4, 12 + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4) });
    texts.push({ p, at, out: big ? 1e9 : at + 1.05 });
  }
})();
if (P.to) (async () => {
  const { points } = await textPoints(`for ${P.to}`, { font: 'italic 400 120px Fraunces, serif', width: 14, step: 3, maxPoints: 6000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 6.5;
  texts.push({ p: morphPoints(scene, points, { colours: [0x9fd3ff, 0xffffff], size: 0.09, spread: 20 }), at: 7.5, out: 1e9 });
})();
photoMorph(ctx, { position: [0, 22, -2], width: 6, at: 8.5, dur: 3, count: 8000, size: 0.12, spread: 20 });

let nextAuto = 5;
ctx.onReplay(() => (nextAuto = 5));
canvas.addEventListener('pointerdown', (e) => {
  const v = new THREE.Vector3((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
  const k = -camera.position.z / v.z, p = camera.position.clone().addScaledVector(v, k);
  fire(p.x, Math.max(6, p.y), Math.random() < 0.25 ? 'heart' : 'sphere');
});
ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T; fw.update(dt);
  for (const x of texts) { const u = x.p.userData.u; u.uTime.value = T; u.uK.value = ss(x.at - 0.6, x.at, t) * (1 - ss(x.out, x.out + 0.4, t)); }
  if (t > 5 && t > nextAuto) { fire((Math.random() - 0.5) * 50, 14 + Math.random() * 12, Math.random() < 0.15 ? 'ring' : Math.random() < 0.12 ? 'heart' : 'sphere'); nextAuto = t + (t < 9 ? 0.18 : 0.7 + Math.random() * 0.8); }
  if (t > 3.6 && t < 3.6 + dt * 1.5) for (let i = 0; i < 6; i++) fire((i - 2.5) * 9, 18 + Math.random() * 6);
});
