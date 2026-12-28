// Ramadan: the crescent is sighted over a quiet city. Lanterns light up one by one and float into the
// night sky, the mosque glows, and "Ramadan Kareem" writes itself in golden light.
import { boot, THREE, Q, ss, lerp, stars, textPoints, morphPoints, photoMorph } from '/assets/core.js';
import { crescent, lantern, mosque } from './_islamic.js';

const ctx = boot({
  eyebrow: 'رمضان كريم · the holy month', title: 'Ramadan Kareem',
  accent: '#ffc870', accent2: '#8fd3ff', background: '#050616', fov: 45, camera: [0, 5, 34], target: [0, 10, 0], bloom: [0.85, 0.5, 0.35],
  revealAt: 10, cardTop: true, greeting: (n) => `Dear ${n}, Ramadan Mubarak!`,
  defaultMsg: 'May this blessed month fill your home with peace, your heart with light, and your duas with answers.', shareText: 'Ramadan Kareem 🌙',
  photoHint: 'glows beside the crescent',
});
const { scene, camera, controls } = ctx;
scene.fog = new THREE.FogExp2(0x050616, 0.008);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); gl_FragColor = vec4(mix(vec3(.10,.07,.22), vec3(.01,.015,.05), pow(h,.6)), 1.); }` })));
const sky = stars(scene, 4000, 170, 0.05);
scene.add(new THREE.HemisphereLight(0x6a6aff, 0x100808, 0.35));

const moon = crescent(5); moon.position.set(-22, 34, -60); scene.add(moon);
photoMorph(ctx, { position: [-8, 34, -55], width: 7, at: 9, dur: 3, count: 8000, size: 0.18, spread: 30 });

const m = mosque(); m.position.set(0, 0, -14); scene.add(m);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x0c0a14, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const mosqueLight = new THREE.PointLight(0xffb060, 0, 40, 1.5); mosqueLight.position.set(0, 4, -6); scene.add(mosqueLight);
// houses either side
for (let i = 0; i < 40; i++) {
  const s = i % 2 ? 1 : -1, w = 3 + Math.random() * 4, h = 3 + Math.random() * 6;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), new THREE.MeshStandardMaterial({ color: 0x120f1f, roughness: 1 })); b.position.set(s * (16 + Math.random() * 40), h / 2, -10 - Math.random() * 40); scene.add(b);
  for (let k = 0; k < 3; k++) if (Math.random() < 0.6) { const win = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshBasicMaterial({ color: 0xffc06a })); win.position.set(b.position.x + (Math.random() - 0.5) * (w - 1), 1 + Math.random() * (h - 2), b.position.z + 2.01); scene.add(win); }
}

// string of hanging lanterns across the street + floating sky lanterns
const hang = [], fly = [];
for (let i = 0; i < 11; i++) { const L = lantern([0xffb347, 0xff6b6b, 0x7fd8ff, 0xa6ff8f][i % 4], 0.9); const x = (i - 5) * 3; L.position.set(x, 9 - Math.cos((i - 5) / 5 * 1.2) * 2.2 + 0.4, 6); L.userData.on = 0.8 + i * 0.25; scene.add(L); hang.push(L); }
{ const pts = []; for (let i = 0; i <= 50; i++) { const x = -16 + i / 50 * 32; pts.push(new THREE.Vector3(x, 10.4 - Math.cos(x / 15 * 1.2) * 2.2, 6)); }
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8a6a3a }))); }
for (let i = 0; i < 26 * Q + 8; i++) { const L = lantern(0xffa040, 0.6 + Math.random() * 0.5); L.userData = { ...L.userData, x: (Math.random() - 0.5) * 60, z: -Math.random() * 40 + 4, v: 0.6 + Math.random() * 0.8, d: 3 + Math.random() * 6, ph: Math.random() * 6 }; L.visible = false; scene.add(L); fly.push(L); }

let title = null;
(async () => {
  const { points } = await textPoints('رمضان كريم', { font: "700 170px 'Amiri', 'Noto Naskh Arabic', serif", width: 16, step: 3, maxPoints: 14000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 22;
  title = morphPoints(scene, points, { colours: [0xffd27a, 0xffe9b8, 0xffb347], size: 0.12, spread: 30 });
})();

ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T;
  moon.material.uniforms.uO.value = ss(0.5, 3, t);
  mosqueLight.intensity = 30 * ss(2, 5, t);
  for (const L of hang) { const on = ss(L.userData.on, L.userData.on + 0.4, t); L.userData.glow.material.opacity = on * (0.85 + 0.15 * Math.sin(T * 3 + L.position.x)); L.children[0].material.opacity = 0.2 + 0.75 * on; L.rotation.y = Math.sin(T * 0.8 + L.position.x) * 0.25; }
  for (const L of fly) { const u = L.userData, k = t - u.d; L.visible = k > 0; if (k > 0) L.position.set(u.x + Math.sin(T * 0.5 + u.ph) * 1.2, 1 + k * u.v, u.z); }
  if (title) { const u = title.userData.u; u.uTime.value = T; u.uK.value = ss(6, 9.5, t); }
  if (!ctx.manual) { const e = ss(0, 12, t); camera.position.set(Math.sin(t * 0.05) * 6, lerp(4, 7, e), lerp(38, 30, e)); controls.target.set(0, lerp(8, 15, e), 0); }
});
