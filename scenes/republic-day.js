// Republic Day: dawn at India Gate. Three jets fly past trailing saffron, white and green smoke,
// the tricolour ripples on Kartavya Path, the Ashoka Chakra turns in light, and marigold petals rain down.
import { boot, THREE, Q, ss, lerp, glowTexture, fireworks, photoMorph, stars } from '/assets/core.js';
import { wavingFlag, chakra, SAFFRON, GREEN } from './_india.js';

const ctx = boot({
  eyebrow: '26 january · गणतंत्र दिवस', title: 'Happy Republic Day',
  accent: '#ff9933', accent2: '#4fd18b', background: '#0a0f24', fov: 45, camera: [0, 4, 30], target: [0, 7, 0], bloom: [0.35, 0.4, 0.85], exposure: 0.85,
  revealAt: 10, cardTop: true, greeting: (n) => `Dear ${n}, गणतंत्र दिवस की हार्दिक शुभकामनाएं!`,
  defaultMsg: 'Proud of our Constitution, proud of our people. Jai Hind! 🇮🇳', shareText: 'Happy Republic Day 🇮🇳',
  photoHint: 'glows in the chakra above the gate',
});
const { scene, camera, controls } = ctx;

const skyU = { uK: { value: 0 } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: skyU, depthWrite: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uK; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.);
    vec3 a = mix(vec3(.12,.12,.3), vec3(.03,.04,.12), h), b = mix(vec3(.95,.6,.38), vec3(.22,.42,.8), smoothstep(0.,.5,h));
    gl_FragColor = vec4(mix(a, b, uK), 1.); }` })));
const sky = stars(scene, 1500, 140, 0.1);
scene.add(new THREE.HemisphereLight(0xfff0dd, 0x3a2a1a, 1.0));
const sunL = new THREE.DirectionalLight(0xffd2a0, 2.2); sunL.position.set(-10, 12, 14); scene.add(sunL);

// Kartavya Path: road, lawns, lamp rows
const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 200), new THREE.MeshStandardMaterial({ color: 0xb58a64, roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.z = 60; scene.add(road);
for (const s of [-1, 1]) { const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 200), new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: 1 })); lawn.rotation.x = -Math.PI / 2; lawn.position.set(s * 34, -0.01, 60); scene.add(lawn); }
const lampTex = glowTexture('rgba(255,220,150,1)', 'rgba(255,160,60,0)');
for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const l = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex, blending: THREE.AdditiveBlending, depthWrite: false })); l.position.set(s * 5, 2, 6 + i * 6); l.scale.setScalar(1.4); scene.add(l);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2), new THREE.MeshStandardMaterial({ color: 0x222222 })); pole.position.set(s * 5, 1, 6 + i * 6); scene.add(pole); }

// India Gate: an arch extruded from a shape with a hole
{
  const stone = new THREE.MeshStandardMaterial({ color: 0xd6a77a, roughness: 0.85 });
  const W = 9, H = 16, s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.closePath();
  const hole = new THREE.Path(); hole.moveTo(-2.4, 0); hole.lineTo(-2.4, 8); hole.absarc(0, 8, 2.4, Math.PI, 0, true); hole.lineTo(2.4, 0); hole.closePath(); s.holes.push(hole);
  const gate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), stone); gate.position.z = -1.5; scene.add(gate);
  const tiers = [[10, 1.2, 4], [8.4, 1.4, 3.4], [6.4, 1.2, 2.6]]; let y = H;
  for (const [w, h, d] of tiers) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stone); b.position.set(0, y + h / 2, 0); scene.add(b); y += h; }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), stone); dome.position.y = y; scene.add(dome);
  // Amar Jawan flame bowl
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,180,80,1)', 'rgba(255,80,0,0)'), blending: THREE.AdditiveBlending, depthWrite: false })); flame.position.set(0, 1.2, 4); flame.scale.setScalar(1.5); scene.add(flame);
}

// glowing chakra above the gate
const chakraTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.shadowColor = '#7fa8ff'; x.shadowBlur = 20; chakra(x, 256, 256, 220, '#c9dcff'); const t = new THREE.CanvasTexture(c); return t; })();
const chakraM = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ map: chakraTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
chakraM.position.set(0, 26, -2); scene.add(chakraM);
photoMorph(ctx, { position: [0, 26, -1.9], width: 4.4, at: 9, dur: 3, count: 7000, size: 0.12, spread: 20 });

// flags on both sides
const flags = [];
for (const s of [-1, 1]) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 14), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.6, roughness: 0.3 })); pole.position.set(s * 12, 7, 4); scene.add(pole);
  const f = wavingFlag(4.5, 3); f.mesh.position.set(s * 12, 12.4, 4); if (s < 0) f.mesh.scale.x = 1; scene.add(f.mesh); flags.push(f);
}

// jets + tricolour smoke trails
const TRAIL = Math.floor(5000 * Q), jets = [SAFFRON, 0xffffff, GREEN].map((c, i) => {
  const pos = new Float32Array(TRAIL * 3), age = new Float32Array(TRAIL).fill(99), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAge', new THREE.BufferAttribute(age, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aAge; varying float vA; void main(){ vA = clamp(1. - aAge/9., 0., 1.); vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = (40. + aAge*30.)/-mv.z * 2.5; }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor = vec4(uC, vA*.12*smoothstep(.5,0.,d)); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x9aa4b0, metalness: 0.7, roughness: 0.3 })); jet.rotation.z = -Math.PI / 2; scene.add(jet);
  return { pos, age, g, jet, off: (i - 1) * 1.3, head: 0 };
});

// marigold + rose petal shower
const NP = Math.floor(2500 * Q), pp = new Float32Array(NP * 3), pv = [];
const petalCols = new Float32Array(NP * 3), pc = [0xff9933, 0xffb627, 0xffd23f, 0xff4f6d, 0xffffff].map((h) => new THREE.Color(h));
for (let i = 0; i < NP; i++) { pp.set([(Math.random() - 0.5) * 30, 30 + Math.random() * 30, (Math.random() - 0.5) * 20 + 6], i * 3); pv.push(0.8 + Math.random() * 1.2, Math.random() * 6); pc[i % pc.length].toArray(petalCols, i * 3); }
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(petalCols, 3));
const petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0 })); petals.frustumCulled = false; scene.add(petals);

const fw = fireworks(scene, { pool: 40000, size: 0.2 }); ctx.onResize = () => fw.resize();
let nextFw = 13;
ctx.onReplay(() => { nextFw = 13; for (const j of jets) j.age.fill(99); });

ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T; sky.userData.u.uOpacity.value = 1 - ss(0, 5, t);
  skyU.uK.value = ss(0, 6, t);
  for (const f of flags) f.update(T);
  chakraM.material.opacity = ss(6, 8, t); chakraM.rotation.z = -T * 0.4;
  // jets fly in a V over the gate between 2.5 s and 9 s
  const k = (t - 2.5) / 6.5;
  for (const j of jets) {
    j.jet.visible = k > 0 && k < 1;
    const x = lerp(-70, 70, k), y = 22 + Math.sin(k * Math.PI) * 4, z = 8 + j.off * 2;
    j.jet.position.set(x, y + j.off * 0.3, z);
    if (k > 0 && k < 1) for (let s = 0; s < 6; s++) { const i = j.head; j.head = (j.head + 1) % TRAIL; j.pos.set([x - 0.8 - s * 0.15, y + j.off * 0.3 + (Math.random() - 0.5) * 0.2, z + (Math.random() - 0.5) * 0.2], i * 3); j.age[i] = 0; }
    for (let i = 0; i < TRAIL; i++) { j.age[i] += dt; j.pos[i * 3 + 1] -= dt * 0.05; }
    j.g.attributes.position.needsUpdate = true; j.g.attributes.aAge.needsUpdate = true;
  }
  // petals
  petals.material.opacity = ss(9, 10, t);
  if (t > 9) { for (let i = 0; i < NP; i++) { pp[i * 3 + 1] -= dt * pv[i * 2]; pp[i * 3] += Math.sin(T + pv[i * 2 + 1]) * dt * 0.6; if (pp[i * 3 + 1] < 0) pp[i * 3 + 1] = 30 + Math.random() * 10; } pg.attributes.position.needsUpdate = true; }
  fw.update(dt);
  if (t > nextFw) { const c = [[SAFFRON, 0xffd2a0], [0xffffff, 0xdfe8ff], [GREEN, 0x7fe3a0]][(Math.random() * 3) | 0];
    fw.launch(new THREE.Vector3((Math.random() - 0.5) * 20, 0, -6), new THREE.Vector3((Math.random() - 0.5) * 50, 24 + Math.random() * 10, -10), c, { n: 900, speed: 6 }); nextFw = t + 1 + Math.random(); }
  if (!ctx.manual) { const e = ss(0, 12, t); camera.position.set(Math.sin(t * 0.05) * 6, lerp(3, 7, e), lerp(46, 34, e)); controls.target.set(0, lerp(9, 14, e), 0); }
});
