// Independence Day: morning at the fort. The tricolour is hoisted, unfurls and releases a shower of petals,
// hundreds of kites dance in the sky and tricolour balloons drift up.
import { boot, THREE, Q, ss, lerp, glowTexture, photoMorph } from '/assets/core.js';
import { wavingFlag, SAFFRON, GREEN } from './_india.js';

const ctx = boot({
  eyebrow: '15 august · स्वतंत्रता दिवस', title: 'Happy Independence Day',
  accent: '#ff9933', accent2: '#3ddc84', background: '#8fc3ff', fov: 45, camera: [0, 3, 26], target: [0, 9, 0], bloom: [0.35, 0.4, 0.8],
  revealAt: 9, cardTop: true, greeting: (n) => `Dear ${n}, स्वतंत्रता दिवस की हार्दिक शुभकामनाएं!`,
  defaultMsg: 'Freedom in our hearts, pride in our souls. Jai Hind! 🇮🇳', shareText: 'Happy Independence Day 🇮🇳',
  photoHint: 'flies in the sky with the kites',
});
const { scene, camera, controls } = ctx;
scene.fog = new THREE.Fog(0xbfdcff, 60, 160);
scene.add(new THREE.Mesh(new THREE.SphereGeometry(170, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(vec3(1.,.86,.7), vec3(.35,.6,.98), smoothstep(0.,.45,h)); c += vec3(1.,.8,.5)*pow(max(0.,dot(vP, normalize(vec3(.6,.25,-1.)))), 30.)*.8; gl_FragColor = vec4(c,1.); }` })));
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a6a4a, 1.1));
const sunL = new THREE.DirectionalLight(0xfff0d8, 2.4); sunL.position.set(20, 25, 15); scene.add(sunL);

// red sandstone fort wall with crenellations and two chhatris
{
  const red = new THREE.MeshStandardMaterial({ color: 0xa8432f, roughness: 0.9 }), white = new THREE.MeshStandardMaterial({ color: 0xf2ead8, roughness: 0.7 });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(70, 8, 4), red); wall.position.set(0, 4, -12); scene.add(wall);
  const crenel = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 4), red, 70), m = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) { m.makeTranslation(-34.5 + i, 8.5, -12); crenel.setMatrixAt(i, m); } scene.add(crenel);
  for (const x of [-8, 8]) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 12, 16), red); tower.position.set(x, 6, -11); scene.add(tower);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, c = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2), white); c.position.set(x + Math.cos(a) * 1.6, 13, -11 + Math.sin(a) * 1.6); scene.add(c); }
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.position.set(x, 14, -11); scene.add(dome);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.8, roughness: 0.3 })); fin.position.set(x, 16.3, -11); scene.add(fin);
  }
  const gateArch = new THREE.Mesh(new THREE.BoxGeometry(5, 6, 0.3), new THREE.MeshStandardMaterial({ color: 0x3a1a12 })); gateArch.position.set(0, 3, -9.9); scene.add(gateArch);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ color: 0x6f9a4a, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
}

// the flagpole and the flag being hoisted
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 20, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.4, roughness: 0.3 })); pole.position.set(0, 10, 0); scene.add(pole);
const knob = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 8), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.9, roughness: 0.2 })); knob.position.set(0, 20.1, 0); scene.add(knob);
const flag = wavingFlag(6, 4, { unfurl: 0 }); flag.mesh.position.set(0.12, 2, 0); scene.add(flag.mesh);

// petals released when the flag unfurls
const NP = Math.floor(3000 * Q), pp = new Float32Array(NP * 3), pvel = new Float32Array(NP * 3), pcol = new Float32Array(NP * 3);
const pc = [0xff9933, 0xffb627, 0xff4f6d, 0xffffff, 0xffd23f].map((h) => new THREE.Color(h));
for (let i = 0; i < NP; i++) pc[i % pc.length].toArray(pcol, i * 3);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
const petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0 })); petals.frustumCulled = false; scene.add(petals);
const releasePetals = () => { for (let i = 0; i < NP; i++) { pp.set([Math.random() * 6, 16 + Math.random() * 4, (Math.random() - 0.5) * 0.4], i * 3); pvel.set([(Math.random() - 0.3) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4], i * 3); } };

// kites: diamonds with a tail and a string to the ground
const kiteCols = [0xff3b6b, 0xffd23f, 0x2ec4b6, 0x7b2ff7, 0xff9933, 0x138808, 0xffffff, 0x3a86ff];
const kites = [];
const diamond = new THREE.Shape(); diamond.moveTo(0, 0.9); diamond.lineTo(0.6, 0); diamond.lineTo(0, -0.7); diamond.lineTo(-0.6, 0); diamond.closePath();
const kiteGeo = new THREE.ShapeGeometry(diamond);
for (let i = 0; i < 60 * Q + 10; i++) {
  const g = new THREE.Group(), c = kiteCols[i % kiteCols.length];
  const body = new THREE.Mesh(kiteGeo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, roughness: 0.6, emissive: c, emissiveIntensity: 0.15 })); g.add(body);
  const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 1.6), new THREE.MeshBasicMaterial({ color: 0x222222 })); stripe.position.z = 0.01; g.add(stripe);
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.2), new THREE.MeshStandardMaterial({ color: kiteCols[(i + 3) % kiteCols.length], side: THREE.DoubleSide })); tail.position.y = -1.3; g.add(tail);
  const home = new THREE.Vector3((Math.random() - 0.5) * 110, 18 + Math.random() * 30, -20 - Math.random() * 60);
  g.position.copy(home); g.scale.setScalar(0.8 + Math.random() * 0.8); scene.add(g);
  const sg = new THREE.BufferGeometry().setFromPoints([home, home.clone().setY(0).add(new THREE.Vector3((Math.random() - 0.5) * 30, 0, 30 + Math.random() * 20))]);
  const str = new THREE.Line(sg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })); scene.add(str);
  kites.push({ g, home, str, ph: Math.random() * 6, sp: 0.6 + Math.random() * 0.8, tail });
}

// tricolour balloons
const NB = Math.floor(80 * Q) + 20, balloons = [];
const bGeo = new THREE.SphereGeometry(0.5, 16, 12); bGeo.scale(1, 1.2, 1);
for (let i = 0; i < NB; i++) {
  const m = new THREE.Mesh(bGeo, new THREE.MeshStandardMaterial({ color: [SAFFRON, 0xffffff, GREEN][i % 3], roughness: 0.25, metalness: 0.1 }));
  m.userData = { x: (Math.random() - 0.5) * 40, z: Math.random() * 14 - 4, v: 1 + Math.random() * 1.5, d: Math.random() * 6 };
  m.position.set(m.userData.x, -5, m.userData.z); scene.add(m); balloons.push(m);
}
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,240,210,1)', 'rgba(255,200,120,0)', 128), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sunGlow.position.set(60, 40, -120); sunGlow.scale.setScalar(50); scene.add(sunGlow);
photoMorph(ctx, { position: [-10, 22, -4], width: 6, at: 8.5, dur: 3, count: 8000, size: 0.1, spread: 25 });

let released = false;
ctx.onReplay(() => { released = false; petals.material.opacity = 0; });
ctx.onFrame((t, dt, T) => {
  flag.update(T);
  const rise = ss(0.8, 5, t); flag.mesh.position.y = lerp(2, 18, rise);
  flag.u.uOpen.value = ss(5.2, 6.2, t);
  if (t > 5.3 && !released) { released = true; releasePetals(); }
  petals.material.opacity = released ? 1 - ss(12, 16, t) : 0;
  if (released) { for (let i = 0; i < NP; i++) { const j = i * 3; pvel[j + 1] -= dt * 1.4; pvel[j] *= 0.995; pvel[j + 2] *= 0.995; pvel[j + 1] = Math.max(pvel[j + 1], -1.2);
    pp[j] += pvel[j] * dt + Math.sin(T * 2 + i) * dt * 0.3; pp[j + 1] = Math.max(0.05, pp[j + 1] + pvel[j + 1] * dt); pp[j + 2] += pvel[j + 2] * dt; } pg.attributes.position.needsUpdate = true; }
  for (const k of kites) {
    const p = k.g.position; p.set(k.home.x + Math.sin(T * k.sp + k.ph) * 2.5, k.home.y + Math.sin(T * k.sp * 1.7 + k.ph) * 1.4, k.home.z);
    k.g.rotation.z = Math.sin(T * k.sp * 1.3 + k.ph) * 0.4; k.tail.rotation.z = Math.sin(T * 4 + k.ph) * 0.4;
    const a = k.str.geometry.attributes.position; a.setXYZ(0, p.x, p.y - 0.6, p.z); a.needsUpdate = true;
  }
  for (const b of balloons) { const u = b.userData; const y = ((t - 2) * u.v + u.d * 4) % 50 - 5; b.visible = t > 6; b.position.set(u.x + Math.sin(T + u.d) * 0.8, y, u.z); }
  if (!ctx.manual) { const e = ss(0, 10, t); camera.position.set(Math.sin(t * 0.06) * 8, lerp(2.5, 6, e), lerp(30, 24, e)); controls.target.set(0, lerp(8, 14, ss(0, 6, t)), 0); }
});
