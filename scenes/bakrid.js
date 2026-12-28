// Eid al-Adha (Bakrid): a golden desert sunset turns to dusk. A great geometric rosette assembles from light
// in the sky, the crescent and star appear, lanterns glow over the dunes and "Eid al-Adha Mubarak" shines in gold.
import { boot, THREE, Q, ss, lerp, stars, textPoints, morphPoints, photoMorph } from '/assets/core.js';
import { crescent, lantern, mosque } from './_islamic.js';

const ctx = boot({
  eyebrow: 'عيد الأضحى مبارك · eid al-adha', title: 'Eid al-Adha Mubarak',
  accent: '#ffcf6e', accent2: '#4fd1c5', background: '#06141a', fov: 45, camera: [0, 4, 36], target: [0, 12, 0], bloom: [0.8, 0.5, 0.3],
  revealAt: 10, cardTop: true, greeting: (n) => `Dear ${n}, Eid Mubarak!`,
  defaultMsg: 'May Allah accept your sacrifices and fill your life with barakah, today and always.', shareText: 'Eid al-Adha Mubarak ✨',
  photoHint: 'shines inside the golden rosette',
});
const { scene, camera, controls } = ctx;
const skyU = { uK: { value: 0 } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: skyU, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uK; varying vec3 vP; void main(){ float h = clamp(vP.y,0.,1.);
    vec3 sunset = mix(vec3(1.,.55,.25), vec3(.35,.25,.5), smoothstep(0.,.5,h));
    vec3 dusk = mix(vec3(.05,.22,.28), vec3(.01,.04,.07), smoothstep(0.,.6,h));
    gl_FragColor = vec4(mix(sunset, dusk, uK), 1.); }` })));
const sky = stars(scene, 3000, 170, 0.1);
const hemi = new THREE.HemisphereLight(0xffd6a0, 0x2a1a08, 1); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xff9a50, 2); sunL.position.set(-20, 6, -30); scene.add(sunL);

// dunes: displaced plane
{
  const g = new THREE.PlaneGeometry(400, 200, 160, 80); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.max(0, Math.sin(x * 0.05 + z * 0.02) * 3 + Math.sin(x * 0.11 - z * 0.07) * 1.8 + (z < -20 ? 2 : 0))); }
  g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xc28a4a, roughness: 1 })));
}
const m = mosque({ color: 0x1a1410, domeColor: 0x0f3b3b, lit: 0xffd27a }); m.position.set(0, 2, -60); m.scale.setScalar(1.3); scene.add(m);

// rosette: a 16-fold girih star made of particles, assembling ring by ring
const rosettePts = [];
{
  const N = Math.floor(26000 * Q);
  for (let i = 0; i < N; i++) {
    const layer = i % 5, a = Math.random() * Math.PI * 2;
    let r;
    if (layer === 0) { const k = 16, f = Math.abs(((a * k / (Math.PI * 2)) % 1) - 0.5) * 2; r = 4 + 2.2 * f; }             // 16-point star
    else if (layer === 1) { const k = 8, f = Math.abs(((a * k / (Math.PI * 2) + 0.5) % 1) - 0.5) * 2; r = 7 + 1.6 * (1 - f); } // 8-point star
    else if (layer === 2) r = 9.4 + Math.sin(a * 32) * 0.25;                                                                   // scalloped ring
    else if (layer === 3) { const k = 16, f = Math.abs(((a * k / (Math.PI * 2)) % 1) - 0.5) * 2; r = 2 + 1.6 * (1 - f); }
    else r = 10.6;
    rosettePts.push(Math.cos(a) * r, Math.sin(a) * r, (Math.random() - 0.5) * 0.1);
  }
}
const rosette = morphPoints(scene, new Float32Array(rosettePts), { colours: [0xffd27a, 0xfff0c8, 0x4fd1c5, 0xffb347, 0xffffff], size: 0.07, spread: 40 });
rosette.position.set(0, 24, -30);
photoMorph(ctx, { position: [0, 24, -29.8], width: 6, at: 8.5, dur: 3, count: 8000, size: 0.12, spread: 15 });

const moon = crescent(2.6, 0xfff0c8); moon.position.set(22, 30, -50); scene.add(moon);
const star = new THREE.Mesh(new THREE.CircleGeometry(0.6, 5), new THREE.MeshBasicMaterial({ color: 0xfff0c8, fog: false, transparent: true, opacity: 0 })); star.position.set(25.5, 31.5, -50); scene.add(star);

const lanterns = [];
for (let i = 0; i < 14; i++) { const L = lantern([0xffb347, 0x4fd1c5, 0xffd27a][i % 3], 1.1); const a = i / 14 * Math.PI * 2;
  L.position.set(Math.cos(a) * 12, 3.2 + Math.sin(a * 2) * 0.3, Math.sin(a) * 5 + 4); scene.add(L); lanterns.push(L); }

let title = null;
(async () => {
  const { points } = await textPoints('عيد الأضحى مبارك', { font: "700 150px 'Amiri', 'Noto Naskh Arabic', serif", width: 18, step: 3, maxPoints: 13000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 10.5;
  title = morphPoints(scene, points, { colours: [0xffd27a, 0xfff0c8], size: 0.1, spread: 30 });
})();

ctx.onFrame((t, dt, T) => {
  const dusk = ss(1, 8, t); skyU.uK.value = dusk; sky.userData.u.uOpacity.value = dusk; sky.userData.u.uTime.value = T;
  hemi.intensity = lerp(1, 0.35, dusk); sunL.intensity = lerp(2, 0.2, dusk);
  const ru = rosette.userData.u; ru.uTime.value = T; ru.uK.value = ss(3, 8, t); rosette.rotation.z = T * 0.05;
  moon.material.uniforms.uO.value = ss(5, 7, t); star.material.opacity = ss(5, 7, t);
  lanterns.forEach((L, i) => { const on = ss(4 + i * 0.2, 4.6 + i * 0.2, t); L.userData.glow.material.opacity = on; L.position.y = 3.2 + Math.sin(T + i) * 0.15; });
  if (title) { const u = title.userData.u; u.uTime.value = T; u.uK.value = ss(7, 10, t); }
  if (!ctx.manual) { const e = ss(0, 12, t); camera.position.set(Math.sin(t * 0.04) * 5, lerp(4, 7, e), lerp(40, 32, e)); controls.target.set(0, lerp(10, 16, e), 0); }
});
