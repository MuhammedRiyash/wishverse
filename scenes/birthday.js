// Birthday: a glowing three-tier cake in a dark room. Make a wish and blow out the candles
// (tap the button, or really blow into the microphone), then confetti, balloons and the name in lights.
import { boot, THREE, P, Q, ss, lerp, glowTexture, fireworks, textPoints, morphPoints, photoMorph } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'make a wish', title: P.to ? `Happy Birthday, ${P.to}!` : 'Happy Birthday!',
  accent: '#ff7ab6', accent2: '#7cf0ff', background: '#07050f', fov: 40, camera: [0, 4, 12], target: [0, 2.2, 0], bloom: [0.7, 0.5, 0.45],
  greeting: (n) => `Dear ${n}, may all your wishes come true 🎂`, minDistance: 5, maxDistance: 24,
  defaultMsg: 'Another trip around the sun, and you made it brighter for all of us.', shareText: 'Happy Birthday! 🎂 Make a wish…',
  hint: 'make a wish · then blow (or tap the button)', photoHint: 'appears after the candles go out',
});
const { scene, camera, controls } = ctx;
scene.add(new THREE.HemisphereLight(0x8a7aff, 0x100810, 0.25));
const candleLight = new THREE.PointLight(0xffb060, 12, 12, 1.4); candleLight.position.set(0, 4.6, 0); scene.add(candleLight);
const party = new THREE.PointLight(0xff7ab6, 0, 30, 1.2); party.position.set(4, 8, 6); scene.add(party);
const party2 = new THREE.PointLight(0x7cf0ff, 0, 30, 1.2); party2.position.set(-5, 6, 4); scene.add(party2);

// table + cake
const table = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.3, 64), new THREE.MeshStandardMaterial({ color: 0x2a1a2e, roughness: 0.4, metalness: 0.2 })); table.position.y = -0.15; scene.add(table);
const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.2, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0xf4f0ff, roughness: 0.2, metalness: 0.3 })); plate.position.y = 0.06; scene.add(plate);
const tiers = [[1.9, 1.1, 0xffc2d6], [1.4, 1.0, 0xfff1f6], [0.95, 0.9, 0xffc2d6]];
let y = 0.12;
const cake = new THREE.Group(); scene.add(cake);
for (const [r, h, c] of tiers) {
  const tier = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 })); tier.position.y = y + h / 2; cake.add(tier);
  const drip = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 10, 64), new THREE.MeshStandardMaterial({ color: 0x6b2a3a, roughness: 0.3 })); drip.rotation.x = Math.PI / 2; drip.position.y = y + h; cake.add(drip);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, d = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12 + (k % 3) * 0.08, 4, 8), new THREE.MeshStandardMaterial({ color: 0x6b2a3a, roughness: 0.3 }));
    d.position.set(Math.cos(a) * r, y + h - 0.12 - (k % 3) * 0.04, Math.sin(a) * r); cake.add(d); }
  for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2, s = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.06, 2, 4), new THREE.MeshStandardMaterial({ color: [0xff4f8b, 0x7cf0ff, 0xffd23f, 0x7bff8a][k % 4] }));
    s.position.set(Math.cos(a) * (r + 0.01), y + 0.15 + Math.random() * (h - 0.4), Math.sin(a) * (r + 0.01)); s.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); cake.add(s); }
  y += h;
}
// candles
const flames = [], flameTex = glowTexture('rgba(255,210,120,1)', 'rgba(255,120,20,0)');
const NC = 7;
for (let i = 0; i < NC; i++) {
  const a = i / NC * Math.PI * 2, r = i === 0 ? 0 : 0.55, x = i === 0 ? 0 : Math.cos(a) * r, z = i === 0 ? 0 : Math.sin(a) * r;
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), new THREE.MeshStandardMaterial({ color: [0x7cf0ff, 0xff7ab6, 0xffd23f][i % 3], roughness: 0.4 })); c.position.set(x, y + 0.3, z); cake.add(c);
  const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false })); f.position.set(x, y + 0.72, z); f.scale.set(0.35, 0.6, 1); cake.add(f);
  flames.push(f);
}
const TOP = y;

// smoke after blowing
const NSM = 300, smp = new Float32Array(NSM * 3), sma = new Float32Array(NSM);
const smg = new THREE.BufferGeometry(); smg.setAttribute('position', new THREE.BufferAttribute(smp, 3));
const smoke = new THREE.Points(smg, new THREE.PointsMaterial({ size: 0.25, map: glowTexture('rgba(200,200,220,.6)', 'rgba(200,200,220,0)'), transparent: true, depthWrite: false, opacity: 0 })); smoke.frustumCulled = false; scene.add(smoke);

// confetti (instanced) and balloons
const NCF = Math.floor(1400 * Q), conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.08, 0.14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NCF);
conf.frustumCulled = false; scene.add(conf); const cd = []; const dm = new THREE.Object3D();
const confCols = [0xff4f8b, 0x7cf0ff, 0xffd23f, 0x7bff8a, 0xb983ff, 0xffffff].map((c) => new THREE.Color(c));
for (let i = 0; i < NCF; i++) { conf.setColorAt(i, confCols[i % confCols.length]); cd.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), s: 2 + Math.random() * 4 }); dm.scale.setScalar(0); dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix); }
const balloons = [];
const bGeo = new THREE.SphereGeometry(0.55, 24, 16); bGeo.scale(1, 1.2, 1);
for (let i = 0; i < 24; i++) {
  const g = new THREE.Group(), m = new THREE.Mesh(bGeo, new THREE.MeshPhysicalMaterial({ color: confCols[i % 5], roughness: 0.2, clearcoat: 1, metalness: 0.1 })); g.add(m);
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); str.position.y = -1.6; g.add(str);
  const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 5; g.userData = { x: Math.cos(a) * r, z: Math.sin(a) * r - 2, v: 0.6 + Math.random() * 0.8, ph: Math.random() * 6 };
  g.visible = false; scene.add(g); balloons.push(g);
}
const fw = fireworks(scene, { pool: 40000, size: 0.12, gravity: 1.2 }); ctx.onResize = () => fw.resize();

let nameText = null;
(async () => {
  const { points } = await textPoints(P.to ? `Happy Birthday ${P.to}` : 'Happy Birthday', { font: "italic 600 120px Fraunces, serif", width: 11, step: 3, maxPoints: 12000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 7.2;
  nameText = morphPoints(scene, points, { colours: [0xff7ab6, 0xffd23f, 0x7cf0ff, 0xffffff], size: 0.07, spread: 12,
    from: () => new THREE.Vector3((Math.random() - 0.5) * 0.6, TOP + 0.7, (Math.random() - 0.5) * 0.6) });
  nameText.position.z = -2;
})();
photoMorph(ctx, { position: [0, 10, -2.5], width: 2.6, at: 1e9, dur: 2.5, count: 6000, size: 0.05, spread: 10 });
const photoGroup = scene.children[scene.children.length - 1];

// ---- blow!
let blownAt = -1;
const btn = document.createElement('button'); btn.className = 'pill cta'; btn.innerHTML = '🎂 <span class="lbl">Blow the candles</span>';
btn.style.cssText = 'position:fixed;left:50%;bottom:max(64px, calc(env(safe-area-inset-bottom) + 64px));transform:translateX(-50%);z-index:9;height:52px;padding:0 26px;font-size:16px;white-space:nowrap';
const mic = document.createElement('button'); mic.className = 'pill'; mic.innerHTML = '🎤 <span class="lbl">Blow into mic</span>';
mic.style.cssText = 'position:fixed;left:50%;bottom:128px;transform:translateX(-50%);z-index:9;white-space:nowrap';
document.body.append(btn, mic);
function blow() {
  if (blownAt >= 0) return; blownAt = ctx.t; btn.style.display = mic.style.display = 'none';
  for (let i = 0; i < NSM; i++) { const f = flames[i % NC]; smp.set([f.position.x, f.position.y, f.position.z], i * 3); sma[i] = Math.random() * 1.5; }
  for (const c of cd) { c.p.set((Math.random() - 0.5) * 1, TOP + 0.5, (Math.random() - 0.5) * 1); c.v.set((Math.random() - 0.5) * 7, 5 + Math.random() * 6, (Math.random() - 0.5) * 7); }
  setTimeout(() => ctx.showCard(), 3200);
}
btn.onclick = blow;
mic.onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), ac = new AudioContext(), an = ac.createAnalyser();
    ac.createMediaStreamSource(stream).connect(an); an.fftSize = 512; const buf = new Uint8Array(an.fftSize);
    mic.innerHTML = '🎤 <span class="lbl">Listening… blow!</span>';
    const listen = () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += ((v - 128) / 128) ** 2;
      if (Math.sqrt(s / buf.length) > 0.18) { blow(); stream.getTracks().forEach((tr) => tr.stop()); ac.close(); } else if (blownAt < 0) requestAnimationFrame(listen); };
    listen();
  } catch { mic.innerHTML = '🎤 <span class="lbl">Mic blocked, tap the cake button</span>'; }
};
ctx.onReplay(() => { blownAt = -1; btn.style.display = mic.style.display = ''; mic.innerHTML = '🎤 <span class="lbl">Blow into mic</span>'; });

let nextFw = 0;
ctx.onFrame((t, dt, T) => {
  const since = blownAt < 0 ? -1 : t - blownAt;
  flames.forEach((f, i) => { const out = since < 0 ? 1 : 1 - ss(0, 0.15 + i * 0.04, since); f.material.opacity = out; f.scale.set(0.35 * (0.9 + 0.1 * Math.sin(T * 20 + i)), 0.6 * (0.85 + 0.2 * Math.sin(T * 13 + i * 2)), 1); });
  candleLight.intensity = since < 0 ? 10 + Math.sin(T * 17) * 1.5 + Math.sin(T * 7) * 1 : 10 * (1 - ss(0, 0.3, since));
  party.intensity = party2.intensity = since < 0 ? 0 : 40 * ss(0.5, 1.5, since);
  party.position.x = Math.sin(T) * 6; party2.position.z = Math.cos(T * 0.8) * 6;
  smoke.material.opacity = since < 0 ? 0 : 0.5 * (1 - ss(1, 3.5, since));
  if (since >= 0) { for (let i = 0; i < NSM; i++) { if (since < sma[i]) continue; smp[i * 3 + 1] += dt * 0.6; smp[i * 3] += Math.sin(T * 2 + i) * dt * 0.1; } smg.attributes.position.needsUpdate = true; }
  cd.forEach((c, i) => {
    if (since < 0) { dm.scale.setScalar(0); }
    else { c.v.y -= dt * 4.5; c.v.multiplyScalar(Math.exp(-1.2 * dt)); c.v.y = Math.max(c.v.y, -1.2); c.p.addScaledVector(c.v, dt); if (c.p.y < 0.02) c.p.y = 0.02;
      dm.position.copy(c.p); dm.rotation.set(c.r.x + T * c.s, c.r.y + T * c.s * 0.7, 0); dm.scale.setScalar(1); }
    dm.updateMatrix(); conf.setMatrixAt(i, dm.matrix);
  });
  conf.instanceMatrix.needsUpdate = true;
  balloons.forEach((b) => { const u = b.userData; b.visible = since > 0.6; if (b.visible) b.position.set(u.x + Math.sin(T + u.ph) * 0.4, -2 + (since - 0.6) * u.v * 1.6, u.z); });
  if (nameText) { const u = nameText.userData.u; u.uTime.value = T; u.uK.value = since < 0 ? 0 : ss(0.8, 3.5, since); }
  if (photoGroup.children[0]) photoGroup.children[0].userData.u.uK.value = since < 0 ? 0 : ss(3.5, 6, since);
  fw.update(dt);
  if (since > 1.5 && t > nextFw) { fw.launch(new THREE.Vector3((Math.random() - 0.5) * 6, 0, -10), new THREE.Vector3((Math.random() - 0.5) * 20, 9 + Math.random() * 5, -12), [confCols[(Math.random() * 5) | 0].getHex(), 0xffffff], { n: 600, speed: 4, shape: Math.random() < 0.3 ? 'heart' : 'sphere' }); nextFw = t + 0.6 + Math.random(); }
  if (!ctx.manual) { const e = since < 0 ? ss(0, 6, t) * 0.5 : 0.5 + 0.5 * ss(0, 4, since); camera.position.set(Math.sin(t * 0.07) * lerp(10, 15, e), lerp(4, 6.5, e), Math.cos(t * 0.07) * lerp(10, 15, e)); controls.target.set(0, lerp(2.4, 5.5, e), 0); }
});
