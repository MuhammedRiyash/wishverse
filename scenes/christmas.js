// Christmas tree of sentences: every branch is "Merry Christmas" in another language, bent along the branch.
// The tree writes itself bottom-up, then the lights come on, gifts drop and snow falls.
// Based on "Christmas tree of sentences" by @arpita_techai.
import { boot, THREE, P, Q, photoMorph } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'a tree written in every language', title: 'Merry Christmas',
  accent: '#ff4d4d', accent2: '#ffd36e', background: '#03050a', fov: 38, camera: [0, 2.0, 10.5], target: [0, 2.1, 0], bloom: [0.7, 0.4, 0.4],
  revealAt: 9, autoRotate: true, autoRotateSpeed: 1.2, greeting: (n) => `Dear ${n}, Merry Christmas! 🎄`,
  defaultMsg: 'Wishing you warm lights, soft snow, and every happiness this season can hold.', shareText: 'Merry Christmas 🎄',
  photoHint: 'becomes the star on top',
});
const { scene } = ctx;

const WORDS = ['Merry Christmas', 'Feliz Navidad', 'Joyeux Noël', 'Frohe Weihnachten', 'Buon Natale', 'Feliz Natal', 'Vrolijk kerstfeest', 'God jul', 'Wesołych Świąt', 'Veselé Vánoce',
  'Boldog karácsonyt', 'С Рождеством', 'Καλά Χριστούγεννα', 'Mutlu Noeller', 'メリークリスマス', '메리 크리스마스', '圣诞快乐', 'Giáng sinh vui vẻ', 'Selamat Natal', 'Maligayang Pasko',
  'Krismasi Njema', 'Nollaig Shona', 'Mele Kalikimaka', 'Bon Nadal', 'Gleðileg jól', 'Sretan Božić', 'क्रिसमस की शुभकामनाएं', 'கிறிஸ்துமஸ் வாழ்த்துக்கள்', 'ക്രിസ്മസ് ആശംസകൾ'];
if (P.to) WORDS.push(`for ${P.to}`, `${P.to} ♥`);
const TREE_HEIGHT = 4.3, TREE_RADIUS = 1.7, LEVELS = 20, BUILD_TIME = 6, LIGHTS_ON = BUILD_TIME + 0.5;
const COLOURS = [0xffc878, 0xffc878, 0xff2a20, 0x3060ff, 0x30ff60, 0xb050ff, 0xff8a1a];

const CW = 1024, CH = 96, COLS = 4, ROWS = Math.ceil(WORDS.length / COLS);
const atlas = document.createElement('canvas'); atlas.width = CW * COLS; atlas.height = CH * ROWS;
const atlasTex = new THREE.CanvasTexture(atlas); atlasTex.anisotropy = 8;
const ax = atlas.getContext('2d');
const cells = WORDS.map((w, i) => { const x0 = (i % COLS) * CW, y0 = Math.floor(i / COLS) * CH; return { w, x0, y0, u: x0 / atlas.width, v: 1 - (y0 + CH) / atlas.height, du: 0, dv: CH / atlas.height, aspect: 1 }; });
function paintAtlas() {
  ax.clearRect(0, 0, atlas.width, atlas.height); ax.fillStyle = '#fff'; ax.font = "600 64px Georgia, 'Noto Serif', 'Noto Sans', serif"; ax.textBaseline = 'alphabetic';
  for (const c of cells) { const wd = Math.min(CW - 16, ax.measureText(c.w).width); ax.fillText(c.w, c.x0 + 8, c.y0 + 70); c.du = (wd + 16) / atlas.width; c.aspect = (wd + 16) / CH; }
  atlasTex.needsUpdate = true;
}
paintAtlas();

function curve(fn, n = 24) {
  const Pt = [], L = [0]; for (let i = 0; i <= n; i++) Pt.push(fn(i / n));
  for (let i = 1; i <= n; i++) L.push(L[i - 1] + Pt[i].distanceTo(Pt[i - 1]));
  const len = L[n];
  const at = (s) => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < n && L[i] < s) i++;
    const u = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [Pt[i - 1].clone().lerp(Pt[i], u), Pt[i].clone().sub(Pt[i - 1]).normalize()]; };
  return { len, at };
}
const G = { pos: [], uv: [], time: [], shade: [], idx: [] }, UP = new THREE.Vector3(0, 1, 0);
function writeAlong(cv, size, start, duration, shade) {
  let s = Math.random() * size, k = Math.floor(Math.random() * WORDS.length);
  while (s < cv.len - size) {
    const c = cells[k++ % WORDS.length], w = Math.min(size * c.aspect, cv.len - s), seg = Math.max(2, Math.ceil(w / size)), base = G.pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const a = s + w * j / seg, [p, t] = cv.at(a), side = UP.clone().sub(t.clone().multiplyScalar(t.dot(UP))).normalize();
      for (const e of [-0.5, 0.5]) { const q = p.clone().addScaledVector(side, e * size);
        G.pos.push(q.x, q.y, q.z); G.uv.push(c.u + (j / seg) * (w / (size * c.aspect)) * c.du, c.v + (e + 0.5) * c.dv); G.time.push(start + duration * a / cv.len); G.shade.push(shade); }
    }
    for (let j = 0; j < seg; j++) { const a = base + j * 2; G.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    s += w + size * 0.3;
  }
}
const branchCurves = [];
writeAlong(curve((s) => new THREE.Vector3(0, s * (TREE_HEIGHT + 0.1), 0)), 0.05, 0, 1.2, 0.3);
for (let k = 0; k < LEVELS; k++) {
  const u = k / (LEVELS - 1), y = 0.25 + (TREE_HEIGHT - 0.35) * u;
  const len = TREE_RADIUS * Math.pow(1 - u, 0.95) + 0.1, count = Math.round((5 + 4 * (1 - u)) * Math.max(0.7, Q)), start = 0.3 + (BUILD_TIME - 1.2) * u;
  for (let b = 0; b < count; b++) {
    const ang = k * 2.4 + b / count * Math.PI * 2, d = new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)), droop = 0.25 + 0.15 * (1 - u);
    const main = curve((s) => new THREE.Vector3(0, y, 0).addScaledVector(d, len * s).addScaledVector(UP, len * (0.15 * s - droop * s * s + 0.15 * s ** 4)));
    const size = 0.035 + 0.012 * (1 - u), dur = 0.5 + 0.35 * len;
    writeAlong(main, size, start, dur, 1); branchCurves.push(main);
    for (let si = 0.15, side = 1; si < 0.95; si += 0.08 + Math.random() * 0.06, side = -side) {
      const [p, t] = main.at(main.len * si), dir = t.clone().setY(0).normalize().applyAxisAngle(UP, side * 1.0), tl = len * (0.4 - 0.2 * si);
      const twig = curve((v) => p.clone().addScaledVector(dir, tl * v).addScaledVector(UP, tl * (0.05 * v - 0.3 * v * v)), 8);
      writeAlong(twig, size * 0.78, start + dur * si, 0.35, 0.8); branchCurves.push(twig);
    }
  }
}
// fonts may arrive after the first paint: repaint the atlas (layout keeps the first measurements)
document.fonts.ready.then(paintAtlas);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
geo.setAttribute('aTime', new THREE.Float32BufferAttribute(G.time, 1)); geo.setAttribute('aShade', new THREE.Float32BufferAttribute(G.shade, 1)); geo.setIndex(G.idx);
const U = { uT: { value: 0 }, uMap: { value: atlasTex }, uLights: { value: 0 } };
scene.add(new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true,
  vertexShader: `attribute float aTime, aShade; varying vec2 vUv; varying float vTime, vShade; void main(){ vUv = uv; vTime = aTime; vShade = aShade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D uMap; uniform float uT, uLights; varying vec2 vUv; varying float vTime, vShade;
    void main(){ if (uT < vTime) discard; float g = texture2D(uMap, vUv).a; if (g < 0.08) discard;
      vec3 col = vec3(0.03, 0.10, 0.04) * (0.6 + 0.6 * vShade) + vec3(0.05, 0.04, 0.01) * uLights;
      col += vec3(1.0, 0.85, 0.55) * exp(-(uT - vTime) / 0.08); gl_FragColor = vec4(col, min(1.0, g * 2.0)); }` })));

const NB = Math.floor(400 * Q), bp = new Float32Array(NB * 3), bc = new Float32Array(NB * 3), bt = new Float32Array(NB);
for (let i = 0; i < NB; i++) { const cv = branchCurves[Math.floor(Math.random() * branchCurves.length)], [p] = cv.at(cv.len * (0.4 + Math.random() * 0.6));
  bp.set([p.x, p.y, p.z], i * 3); new THREE.Color(COLOURS[Math.floor(Math.random() * COLOURS.length)]).toArray(bc, i * 3); bt[i] = LIGHTS_ON + Math.random() * 2; }
const bulbGeo = new THREE.BufferGeometry();
bulbGeo.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bulbGeo.setAttribute('aCol', new THREE.BufferAttribute(bc, 3)); bulbGeo.setAttribute('aOn', new THREE.BufferAttribute(bt, 1));
scene.add(new THREE.Points(bulbGeo, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uT; attribute vec3 aCol; attribute float aOn; varying vec3 vC; varying float vA;
    void main(){ vC = aCol; vA = smoothstep(aOn, aOn + 0.15, uT) * (0.7 + 0.3 * sin(uT * 3.0 + aOn * 40.0)); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = 150.0 / -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard;
    vec3 c = vC * exp(-d * d * 8.0) * 0.35 + mix(vC, vec3(1.0), 0.5) * exp(-d * d * 60.0) * 1.5; gl_FragColor = vec4(c * vA, 1.0); }` })));

const starCanvas = document.createElement('canvas'); starCanvas.width = starCanvas.height = 256; const sx = starCanvas.getContext('2d');
const grad = sx.createRadialGradient(128, 128, 0, 128, 128, 128); grad.addColorStop(0, 'rgba(255,230,170,1)'); grad.addColorStop(0.25, 'rgba(255,180,80,0.4)'); grad.addColorStop(1, 'rgba(255,150,60,0)');
sx.fillStyle = grad; sx.fillRect(0, 0, 256, 256);
const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(starCanvas), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
star.position.set(0, TREE_HEIGHT + 0.2, 0); star.scale.setScalar(0.9); scene.add(star);
photoMorph(ctx, { position: [0, TREE_HEIGHT + 0.75, 0], width: 0.9, at: BUILD_TIME + 1, dur: 2, count: 4000, size: 0.025, spread: 4 });

scene.add(new THREE.AmbientLight(0x8090c0, 0.8));
const glow = new THREE.PointLight(0xffb36b, 0, 6, 1.6); glow.position.set(0, 1, 0); scene.add(glow);
const gifts = [];
[[0xb3122a, 0xffd36e], [0x1f4fb8, 0xffffff], [0xd9a520, 0xb3122a], [0x1d7a3c, 0xffd36e], [0x6b2fa0, 0xffd36e], [0xf2efe8, 0xc4122f]].forEach(([paper, ribbon], i) => {
  const s = 0.3 + Math.random() * 0.25, g = new THREE.Group(), a = i / 6 * Math.PI * 2;
  g.add(new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.8, s), new THREE.MeshStandardMaterial({ color: paper, roughness: 0.5 })));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(s * 1.01, s * 0.81, s * 0.15), new THREE.MeshStandardMaterial({ color: ribbon, metalness: 0.4, roughness: 0.3 })));
  g.add(new THREE.Mesh(new THREE.BoxGeometry(s * 0.15, s * 0.81, s * 1.01), new THREE.MeshStandardMaterial({ color: ribbon, metalness: 0.4, roughness: 0.3 })));
  g.position.set(Math.cos(a) * 1.0, s * 0.4, Math.sin(a) * 1.0); g.scale.setScalar(0.0001); scene.add(g); gifts.push(g);
});
const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({ color: 0x0b1a0c, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const NS = Math.floor(2500 * Q), snowPos = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) snowPos.set([(Math.random() - 0.5) * 20, Math.random() * 9, (Math.random() - 0.5) * 20], i * 3);
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const flake = document.createElement('canvas'); flake.width = flake.height = 32; const fx = flake.getContext('2d'), fg = fx.createRadialGradient(16, 16, 0, 16, 16, 16);
fg.addColorStop(0, 'rgba(255,255,255,1)'); fg.addColorStop(1, 'rgba(255,255,255,0)'); fx.fillStyle = fg; fx.fillRect(0, 0, 32, 32);
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xc8d4f0, size: 0.06, map: new THREE.CanvasTexture(flake), transparent: true, opacity: 0.55, depthWrite: false })); snow.frustumCulled = false; scene.add(snow);

ctx.onFrame((t, dt) => {
  U.uT.value = t; U.uLights.value = Math.min(1, Math.max(0, (t - LIGHTS_ON) / 2));
  star.material.opacity = Math.min(1, Math.max(0, (t - BUILD_TIME + 0.4) / 0.4));
  glow.intensity = 5 * U.uLights.value;
  gifts.forEach((g, i) => { const k = Math.min(1, Math.max(0, (t - LIGHTS_ON - 1.5 - i * 0.2) / 0.5)); g.scale.setScalar(Math.max(0.0001, k)); });
  for (let i = 0; i < NS; i++) { snowPos[i * 3 + 1] -= dt * 0.6; if (snowPos[i * 3 + 1] < 0) snowPos[i * 3 + 1] = 9; }
  snowGeo.attributes.position.needsUpdate = true;
});
