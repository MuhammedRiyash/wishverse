// Floating flower garden: a heart-shaped meadow under a night sky, fairy-light flowers and butterflies.
// The camera spirals down; then the flowers lift off and float into the recipient's name (or a photo).
// Based on "Floating flower garden" by @arpita_techai.
import { boot, THREE, P, Q, stars, textPoints, ss, photoPoints } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'a garden that never wilts', title: 'She loves flowers, so I grew her a garden',
  accent: '#ff6fa8', accent2: '#ffd27a', background: '#02030a', fog: new THREE.FogExp2(0x02030a, 0.03),
  fov: 45, bloom: [0.5, 0.4, 0.72], revealAt: 11.5, cardTop: true,
  defaultMsg: 'Every flower here blinks for you.', shareText: 'I grew you a garden 🌸',
  hint: 'wait for it · drag to look around', photoHint: 'the flowers float into it',
});
const { scene, camera, controls, renderer } = ctx;
controls.enabled = false;

const FLOWERS = Math.floor(3500 * Q), MEADOW = Math.floor(2600 * Q), HEART_SIZE = 5, BLINK = 3, BUTTERFLIES = 70;
const COLOURS = ['#ff4f8b', '#ffb03a', '#b45cff', '#4f8bff', '#ff7ad9', '#fff2c4'];
const SPIRAL = 7;

const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshBasicMaterial({ color: 0x030805 }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const sky = stars(scene, 3000, 120, 0.05);
const moon = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.MeshBasicMaterial({ color: 0xfff6e0, fog: false }));
moon.position.set(30, 28, -90); moon.lookAt(0, 0, 0); scene.add(moon);

function flowerTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  [[5, 0.42], [12, 0.2], [8, 0.3], [6, 0.38]].forEach(([n, w], i) => {
    const cx = (i % 2) * 128 + 64, cy = Math.floor(i / 2) * 128 + 64;
    for (let k = 0; k < n; k++) {
      x.save(); x.translate(cx, cy); x.rotate(k / n * Math.PI * 2);
      const g = x.createLinearGradient(0, 0, 0, -56); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0.55)');
      x.fillStyle = g; x.beginPath(); x.ellipse(0, -30, 56 * w, 28, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(cx, cy, 9, 0, Math.PI * 2); x.fill();
  });
  return new THREE.CanvasTexture(c);
}
function butterflyTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 60); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0.3)'); x.fillStyle = g;
  for (const s of [-1, 1]) {
    x.beginPath(); x.ellipse(64 + s * 28, 46, 26, 30, s * 0.5, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(64 + s * 22, 86, 18, 22, -s * 0.4, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = '#222'; x.fillRect(61, 36, 6, 60);
  return new THREE.CanvasTexture(c);
}

const heart = (t) => [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
const RIM = []; for (let i = 0; i < 200; i++) { const [x, z] = heart(i / 200 * Math.PI * 2); RIM.push([x * HEART_SIZE / 16, z * HEART_SIZE / 16]); }
function inHeart(x, z) {
  let inside = false;
  for (let i = 0, j = RIM.length - 1; i < RIM.length; j = i++) {
    const [xi, zi] = RIM[i], [xj, zj] = RIM[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
const pos = [], col = [], dat = [];
const add = (x, y, z, c, size, rim) => { const k = new THREE.Color(c); pos.push(x, y, z); col.push(k.r, k.g, k.b); dat.push(size, Math.floor(Math.random() * 4), Math.random(), rim); };
for (let i = 0; i < 420; i++) { const [hx, hz] = heart(i / 420 * Math.PI * 2), s = HEART_SIZE / 16; add(hx * s + (Math.random() - 0.5) * 0.2, 0.3, hz * s + (Math.random() - 0.5) * 0.2, '#ffffff', 0.5, 1); }
for (let n = 0; n < FLOWERS;) { const x = (Math.random() - 0.5) * HEART_SIZE * 2.2, z = (Math.random() - 0.5) * HEART_SIZE * 2.2; if (!inHeart(x, z)) continue; n++;
  add(x, 0.15 + Math.random() * 0.3, z, COLOURS[n % COLOURS.length], 0.3 + Math.random() * 0.2, 0); }
for (let n = 0; n < MEADOW;) { const a = Math.random() * Math.PI * 2, r = HEART_SIZE * 1.3 + Math.random() * 20, x = Math.cos(a) * r, z = Math.sin(a) * r; if (inHeart(x, z)) continue; n++;
  add(x, 0.15 + Math.random() * 0.2, z, COLOURS[n % COLOURS.length], 0.3 + Math.random() * 0.15, -1); }

const U = { uTime: { value: 0 }, uTex: { value: flowerTexture() }, uScale: { value: innerHeight * 1.2 * renderer.getPixelRatio() } };
ctx.onResize = () => (U.uScale.value = innerHeight * 1.2 * renderer.getPixelRatio());
const fg = new THREE.BufferGeometry();
fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setAttribute('aDat', new THREE.Float32BufferAttribute(dat, 4));
scene.add(new THREE.Points(fg, new THREE.ShaderMaterial({
  uniforms: U, vertexColors: true, transparent: true, depthWrite: false,
  vertexShader: `attribute vec4 aDat; uniform float uTime, uScale; varying vec3 vCol; varying vec2 vCell; varying float vB;
    float hash(float n){ return fract(sin(n)*43758.5453); }
    void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = min(aDat.x * uScale / -mv.z, 70.);
      float slot = floor(uTime * ${BLINK.toFixed(1)} * (0.7 + aDat.z) + aDat.z * 50.);
      float on = step(0.45, hash(slot * 13.1 + aDat.z * 91.7)), rim = step(0.5, aDat.w);
      vB = mix(0.05 + 0.85 * on, 0.9 + 0.15 * sin(uTime * 3. + aDat.z * 20.), rim) * (aDat.w < -0.5 ? 0.6 : 1.);
      vCol = color; vCell = vec2(mod(aDat.y, 2.), floor(aDat.y / 2.)); }`,
  fragmentShader: `uniform sampler2D uTex; varying vec3 vCol; varying vec2 vCell; varying float vB;
    void main(){ vec4 t = texture2D(uTex, (vCell + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)) / 2.); if (t.a < 0.05) discard; gl_FragColor = vec4(vCol * t.rgb * vB, t.a); }`,
})));

const bf = [], bTex = butterflyTexture();
for (let i = 0; i < BUTTERFLIES; i++) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: bTex, color: COLOURS[i % COLOURS.length], blending: THREE.AdditiveBlending, depthWrite: false }));
  m.userData = { r: 1 + Math.random() * HEART_SIZE, a: Math.random() * 6.28, h: 1.3 + Math.random() * 1.2, sp: 0.2 + Math.random() * 0.4, f: 12 + Math.random() * 8 };
  scene.add(m); bf.push(m);
}

// ---- petals that float up into a picture: the name, or a photo you pick
let petals = null;
function buildPetals(p, cl, d) {
  if (petals) { scene.remove(petals); petals.geometry.dispose(); }
  const n = p.length / 3, from = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) from.set([(Math.random() - 0.5) * HEART_SIZE * 2, 0.3, (Math.random() - 0.5) * HEART_SIZE * 2], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aFrom', new THREE.BufferAttribute(from, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('aDat', new THREE.Float32BufferAttribute(d, 4));
  petals = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { ...U, uGo: { value: 0 } }, vertexColors: true, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 aFrom; attribute vec4 aDat; uniform float uTime, uScale, uGo; varying vec3 vCol; varying vec2 vCell; varying float vA, vDot;
      void main(){ float w = smoothstep(aDat.z * 0.5, aDat.z * 0.5 + 0.5, uGo);
        vec3 P = mix(aFrom + vec3(0., w * 4., 0.), position, w * w);
        vDot = step(1.5, aDat.w);                                        // photo pixels are drawn as crisp dots
        P.z += sin(position.x * 1.2 - uTime * 2.) * 0.2 * w * (1. - vDot * .85); vA = step(0.001, uGo);
        vec4 mv = modelViewMatrix * vec4(P, 1.); gl_Position = projectionMatrix * mv;
        // a photo dot grows from a petal-sized speck to exactly fill its grid cell once it has arrived
        gl_PointSize = min(aDat.x * uScale / -mv.z * (1. + vDot * .6 * (1. - w)), 40.); vCol = color; vCell = vec2(mod(aDat.y, 2.), floor(aDat.y / 2.)); }`,
    fragmentShader: `uniform sampler2D uTex; varying vec3 vCol; varying vec2 vCell; varying float vA, vDot;
      void main(){ if (vA < .5) discard;
        if (vDot > .5) { vec2 c = abs(gl_PointCoord - .5); if (max(c.x, c.y) > .5) discard; gl_FragColor = vec4(vCol, 1.); return; }
        vec4 t = texture2D(uTex, (vCell + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)) / 2.); if (t.a < 0.05) discard; gl_FragColor = vec4(vCol * t.rgb * 0.9, t.a); }`,
  }));
  scene.add(petals);
}
async function nameBouquet(still = () => true) {
  const { points, count } = await textPoints(`for ${P.to || 'you'} ♥`, { font: 'italic 500 150px Fraunces, serif', width: 9, step: 3, maxPoints: 4200 * Q, jitter: 0.06 });
  const cl = [], d = [], c = new THREE.Color();
  for (let i = 0; i < count; i++) { points[i * 3 + 1] += 4.2; c.set(COLOURS[i % 5]).toArray(cl, i * 3); d.push(0.2 + Math.random() * 0.12, Math.floor(Math.random() * 4), Math.random(), 0); }
  if (still()) buildPetals(points, cl, d);
}
let photoShown = false;
function photoBouquet(img) {
  const cols = Math.round(Math.min(img.width, 170 * Math.sqrt(Q)));
  const { points, colours, count, cell } = photoPoints(img, { width: 6.5, grid: cols, round: false }), d = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { points[i * 3 + 1] += 4.9; d.set([cell * 1.08, 0, Math.random(), 2], i * 4); }
  buildPetals(points, colours, d); photoShown = true;
}
let gen = 0;
ctx.onPhoto(async (img, byUser) => {
  const g = ++gen;
  if (img) photoBouquet(img); else { photoShown = false; await nameBouquet(() => g === gen); }
  if (byUser && ctx.t > SPIRAL) ctx.replay();
});

const cameraAt = (t) => {
  const k = Math.min(t / SPIRAL, 1), e = 1 - (1 - k) ** 2.2, a = -Math.PI * 2 * (1 - e), r = 1 + 9 * e, h = 1.2 + 34 * (1 - e) ** 1.5;
  camera.position.set(Math.sin(a) * r, h, Math.cos(a) * r); controls.target.set(0, 0.4 * e, 0);
};
const END = SPIRAL + 3.5, rest = new THREE.Vector3(0, 4, 13);
ctx.onReplay(() => (controls.enabled = false));
ctx.onFrame((t, dt, T) => {
  U.uTime.value = T; sky.userData.u.uTime.value = T;
  if (!controls.enabled) {
    if (t < SPIRAL) cameraAt(t);
    else if (t < END) { cameraAt(SPIRAL); const e = ss(SPIRAL, END, t); camera.position.lerp(rest, e); controls.target.set(0, 0.4 + 3.8 * e, 0); }
    else { camera.position.copy(rest); controls.target.set(0, 4.2, 0); controls.enabled = true; }
  }
  if (petals) petals.material.uniforms.uGo.value = Math.max(0, (t - SPIRAL) / 3.5);
  // bloom would smear the photo: ease it down while the picture forms
  ctx.bloom.strength = photoShown ? 0.5 - 0.38 * ss(SPIRAL + 1.5, END, t) : 0.5;
  for (const b of bf) {
    const u = b.userData, a = u.a + T * u.sp;
    b.position.set(Math.cos(a) * u.r, u.h + Math.sin(T * 1.3 + u.a) * 0.2, Math.sin(a) * u.r);
    const flap = 0.35 + 0.65 * Math.abs(Math.sin(T * u.f)); b.scale.set(0.35 * flap, 0.3, 1);
  }
});
