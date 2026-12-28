// Eid Milad-un-Nabi: a green dome glows under a starry sky, rays of light rise from it, thousands of
// green and gold lights drift upward, rose petals fall, and the greeting writes itself in light.
// (Respectfully: no figures, only light, architecture and calligraphy.)
import { boot, THREE, Q, ss, lerp, stars, glowTexture, textPoints, morphPoints, photoMorph } from '/assets/core.js';
import { crescent, mosque, starPatternTexture } from './_islamic.js';

const ctx = boot({
  eyebrow: 'ميلاد النبي ﷺ · 12 rabi al-awwal', title: 'Eid Milad-un-Nabi Mubarak',
  accent: '#3ddc84', accent2: '#ffd27a', background: '#03100a', fov: 45, camera: [0, 5, 36], target: [0, 11, 0], bloom: [0.9, 0.55, 0.3],
  revealAt: 10, cardTop: true, greeting: (n) => `Dear ${n}, Eid Milad-un-Nabi Mubarak!`,
  defaultMsg: 'May the light of the Prophet’s ﷺ teachings of mercy, kindness and peace fill your heart and home.', shareText: 'Eid Milad-un-Nabi Mubarak 🌙',
  photoHint: 'glows among the rising lights',
});
const { scene, camera, controls } = ctx;
scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.); gl_FragColor = vec4(mix(vec3(.03,.16,.1), vec3(.0,.02,.02), pow(h,.5)), 1.); }` })));
const sky = stars(scene, 3500, 170, 0.08);
scene.add(new THREE.HemisphereLight(0x9affc8, 0x081008, 0.5));
const key = new THREE.PointLight(0x7dffb2, 0, 60, 1.2); key.position.set(0, 18, 6); scene.add(key);

const m = mosque({ color: 0xe9e2d0, domeColor: 0x1f8a4c, lit: 0xfff0b8 }); m.position.set(0, 0, -10); scene.add(m);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: (() => { const t = starPatternTexture('#1d3a2a', '#0c1a12', 4); t.repeat.set(40, 40); return t; })(), roughness: 0.6 }));
ground.rotation.x = -Math.PI / 2; scene.add(ground);
const moon = crescent(3, 0xfff6d8); moon.position.set(-24, 32, -40); scene.add(moon);

// rays of light rising from the dome
const rays = new THREE.Group(); rays.position.set(0, 15, -10); scene.add(rays);
for (let i = 0; i < 18; i++) {
  const r = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 60), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7dffb2 : 0xffe7a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  r.geometry.translate(0, 30, 0); r.rotation.z = (i - 8.5) * 0.12; r.position.z = -0.5; rays.add(r);
}
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(160,255,200,1)', 'rgba(60,220,130,0)', 128), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
halo.position.set(0, 13, -10); halo.scale.setScalar(26); scene.add(halo);

// rising lights
const NL = Math.floor(1600 * Q), lp = new Float32Array(NL * 3), ld = [];
for (let i = 0; i < NL; i++) ld.push((Math.random() - 0.5) * 70, (Math.random() - 0.5) * 30 - 6, 0.6 + Math.random() * 1.2, Math.random() * 40, Math.random() * 6);
const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
const lightsM = new THREE.PointsMaterial({ size: 0.5, map: glowTexture('rgba(200,255,220,1)', 'rgba(60,220,130,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const lights = new THREE.Points(lg, lightsM); lights.frustumCulled = false; scene.add(lights);
const GOLD = Math.floor(NL / 3);
const lg2 = new THREE.BufferGeometry(); lg2.setAttribute('position', new THREE.BufferAttribute(lp.subarray(0, GOLD * 3), 3));
const gold = new THREE.Points(lg2, new THREE.PointsMaterial({ size: 0.45, map: glowTexture('rgba(255,230,160,1)', 'rgba(255,170,60,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
gold.frustumCulled = false; scene.add(gold);

// rose petals
const NP = Math.floor(1500 * Q), pp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) pp.set([(Math.random() - 0.5) * 40, Math.random() * 40, (Math.random() - 0.5) * 20 + 8], i * 3);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const petals = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.12, color: 0xff5c7a, transparent: true, opacity: 0, map: glowTexture('rgba(255,120,150,1)', 'rgba(255,80,120,0)') , depthWrite: false })); petals.frustumCulled = false; scene.add(petals);

photoMorph(ctx, { position: [20, 24, -20], width: 7, at: 8.5, dur: 3, count: 8000, size: 0.14, spread: 25 });
let title = null;
(async () => {
  const { points } = await textPoints('عيد ميلاد النبي ﷺ', { font: "700 150px 'Amiri', 'Noto Naskh Arabic', serif", width: 18, step: 3, maxPoints: 13000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 30;
  title = morphPoints(scene, points, { colours: [0xffe7a0, 0xfff6d8, 0x7dffb2], size: 0.12, spread: 30 });
  title.position.z = -12;
})();

ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T;
  const glow = ss(1, 5, t);
  key.intensity = 40 * glow; halo.material.opacity = glow * (0.7 + 0.1 * Math.sin(T * 1.5));
  rays.children.forEach((r, i) => (r.material.opacity = glow * (0.05 + 0.04 * Math.sin(T * 0.8 + i))));
  rays.rotation.z = Math.sin(T * 0.15) * 0.05;
  moon.material.uniforms.uO.value = ss(0, 3, t);
  lightsM.opacity = ss(3, 6, t); gold.material.opacity = lightsM.opacity;
  for (let i = 0; i < NL; i++) { const [x, z, v, o, ph] = ld.slice(i * 5, i * 5 + 5); lp.set([x + Math.sin(T * 0.5 + ph) * 0.8, ((T * v + o) % 45), z], i * 3); }
  lg.attributes.position.needsUpdate = true; lg2.attributes.position.needsUpdate = true;
  petals.material.opacity = ss(9, 11, t);
  for (let i = 0; i < NP; i++) { pp[i * 3 + 1] -= dt * 1.2; pp[i * 3] += Math.sin(T + i) * dt * 0.5; if (pp[i * 3 + 1] < 0) pp[i * 3 + 1] = 40; } pg.attributes.position.needsUpdate = true;
  if (title) { const u = title.userData.u; u.uTime.value = T; u.uK.value = ss(6, 9.5, t); }
  if (!ctx.manual) { const e = ss(0, 12, t); camera.position.set(Math.sin(t * 0.05) * 6, lerp(4, 8, e), lerp(40, 32, e)); controls.target.set(0, lerp(9, 17, e), 0); }
});
