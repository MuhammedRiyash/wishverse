// Pongal: dawn breaks over a village courtyard. A kolam draws itself on the ground, the fire catches,
// the decorated clay pot boils over with sweet pongal ("Pongalo Pongal!"), sugarcane stands tall, the sun rises.
import { boot, THREE, Q, ss, lerp, glowTexture, textPoints, morphPoints, photoMorph } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'thai pongal · harvest festival', title: 'Pongalo Pongal!',
  accent: '#ffb627', accent2: '#ff6b35', background: '#1a0d1f', fov: 40, camera: [0, 4.2, 13], target: [0, 1.4, 0], bloom: [0.35, 0.4, 0.85],
  exposure: 0.9, revealAt: 11, cardTop: true, minDistance: 5, maxDistance: 26,
  greeting: (n) => `Dear ${n}, இனிய பொங்கல் நல்வாழ்த்துக்கள்!`,
  defaultMsg: 'May your home overflow with joy, like the pongal pot. Happy harvest!', shareText: 'Pongalo Pongal! 🌾☀️',
  photoHint: 'rises as the morning sun',
});
const { scene, camera, controls } = ctx;

// sky dome: night -> dawn -> golden morning
const skyU = { uK: { value: 0 } };
scene.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: skyU, depthWrite: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uK; varying vec3 vP; void main(){ float h = clamp(vP.y, -.1, 1.);
    vec3 night = mix(vec3(.10,.05,.14), vec3(.02,.02,.06), h);
    vec3 dawn = mix(mix(vec3(1.,.55,.25), vec3(.95,.45,.55), smoothstep(0.,.25,h)), vec3(.25,.35,.7), smoothstep(.2,.8,h));
    vec3 morn = mix(vec3(.95,.62,.35), vec3(.3,.5,.85), smoothstep(0.,.6,h));
    vec3 c = mix(night, dawn, smoothstep(0.,.55,uK)); c = mix(c, morn, smoothstep(.55,1.,uK));
    c += vec3(1.,.6,.2) * pow(max(0., dot(vP, normalize(vec3(0., .12, -1.)))), 18.) * uK;
    gl_FragColor = vec4(c, 1.); }` })));

const hemi = new THREE.HemisphereLight(0xffe2b8, 0x2a1408, 0.2); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xffb36b, 0); sunL.position.set(0, 4, -10); scene.add(sunL);
const fireL = new THREE.PointLight(0xff7a2a, 0, 8, 1.6); fireL.position.set(0, 0.4, 0.4); scene.add(fireL);
const fill = new THREE.DirectionalLight(0xfff0dd, 0.4); fill.position.set(4, 6, 8); scene.add(fill);

// courtyard floor (smeared with cow-dung wash, terracotta tone)
const floorTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#5a3a22'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,24,12' : '110,76,46'},.15)`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, Math.random() * 6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 96), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);

// distant paddy fields + palms silhouettes
for (let i = 0; i < 26; i++) {
  const a = Math.PI + (Math.random() - 0.5) * 2.4, r = 30 + Math.random() * 25, h = 5 + Math.random() * 4, g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, h, 6), new THREE.MeshBasicMaterial({ color: 0x1b0d12 })); trunk.position.y = h / 2; trunk.rotation.z = (Math.random() - 0.5) * 0.2; g.add(trunk);
  for (let k = 0; k < 8; k++) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.5), new THREE.MeshBasicMaterial({ color: 0x1b0d12, side: THREE.DoubleSide })); leaf.position.set(Math.cos(k) * 1.2, h, Math.sin(k) * 1.2); leaf.rotation.set(0.4, -k, -0.5); g.add(leaf); }
  g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); scene.add(g);
}

// ---- kolam: dot grid + a looping line that draws itself + rangoli colour petals
const KU = { uDraw: { value: 0 } };
{
  const dots = [], N = 7, s = 0.55;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (Math.abs(i - 3) + Math.abs(j - 3) <= 4) dots.push((i - 3) * s, 0.02, (j - 3) * s + 4.4);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dots, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09 })));
  const line = [], prog = [], M = 2400;
  for (let i = 0; i <= M; i++) { const th = i / M * Math.PI * 2, r = 1.55 + 0.42 * Math.cos(8 * th) + 0.15 * Math.cos(16 * th);
    line.push(Math.cos(th) * r, 0.025, Math.sin(th) * r + 4.4); prog.push(i / M); }
  for (let i = 0; i <= M; i++) { const th = i / M * Math.PI * 2, r = 0.75 + 0.3 * Math.sin(4 * th); line.push(Math.cos(th) * r, 0.025, Math.sin(th) * r + 4.4); prog.push(0.5 + i / M * 0.5); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); lg.setAttribute('aP', new THREE.Float32BufferAttribute(prog, 1));
  scene.add(new THREE.Points(lg, new THREE.ShaderMaterial({ uniforms: KU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aP; uniform float uDraw; varying float vA; void main(){ vA = step(aP, uDraw) + smoothstep(.03, 0., abs(aP-uDraw))*2.; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 26./-mv.z; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5 || vA<.01) discard; gl_FragColor = vec4(vec3(1.,.97,.92)*vA*.6, 1.); }` })));
  // colour powder fill
  const fp = [], fc = [], fa = [], cols = ['#ff2f6d', '#ffb627', '#2ec4b6', '#7b2ff7', '#ff6b35'].map((h) => new THREE.Color(h));
  for (let i = 0; i < 9000 * Q; i++) { const th = Math.random() * Math.PI * 2, rr = 1.55 + 0.42 * Math.cos(8 * th), r = Math.sqrt(Math.random()) * rr * 0.97;
    if (r < 0.75 + 0.3 * Math.sin(4 * th) + 0.04) continue;
    fp.push(Math.cos(th) * r, 0.02, Math.sin(th) * r + 4.4); cols[Math.floor((th / (Math.PI * 2)) * 16) % cols.length].toArray(fc, fc.length); fa.push(0.45 + Math.random() * 0.1 + (th / (Math.PI * 2)) * 0.1); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3)); fg.setAttribute('aP', new THREE.Float32BufferAttribute(fa, 1));
  scene.add(new THREE.Points(fg, new THREE.ShaderMaterial({ uniforms: KU, vertexColors: true, transparent: true, depthWrite: false,
    vertexShader: `attribute float aP; uniform float uDraw; varying float vA; varying vec3 vC; void main(){ vC = color; vA = smoothstep(aP, aP + .25, uDraw - .5); vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 30./-mv.z; }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5); if(d>.5 || vA<.01) discard; gl_FragColor = vec4(vC, vA*.9); }` })));
}

// ---- the pot (lathe), painted bands, turmeric leaves tied at the neck
const profile = [[0, 0.02], [0.55, 0.05], [0.95, 0.45], [1.05, 0.85], [0.92, 1.25], [0.62, 1.48], [0.6, 1.62], [0.72, 1.72], [0.7, 1.76]].map(([r, y]) => new THREE.Vector2(r, y));
const potR = (y) => { for (let i = 1; i < profile.length; i++) if (y <= profile[i].y) { const a = profile[i - 1], b = profile[i]; return lerp(a.x, b.x, (y - a.y) / (b.y - a.y)); } return 0.7; };
const potTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#b5532a'; x.fillRect(0, 0, 512, 256);
  x.fillStyle = '#f5f0e6'; x.fillRect(0, 70, 512, 10); x.fillRect(0, 150, 512, 10);
  x.strokeStyle = '#f5f0e6'; x.lineWidth = 4; for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(i * 32 + 16, 115, 14, 0, Math.PI * 2); x.stroke(); }
  x.fillStyle = '#d62839'; for (let i = 0; i < 32; i++) { x.beginPath(); x.arc(i * 16 + 8, 115, 3, 0, 7); x.fill(); }
  x.fillStyle = '#ffd23f'; x.fillRect(0, 84, 512, 4); x.fillRect(0, 142, 512, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const pot = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), new THREE.MeshStandardMaterial({ map: potTex, roughness: 0.7, side: THREE.DoubleSide }));
pot.position.y = 0.55; scene.add(pot);
for (let k = 0; k < 9; k++) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.75), new THREE.MeshStandardMaterial({ color: 0x3f8f2f, side: THREE.DoubleSide, roughness: 0.6 }));
  const a = k / 9 * Math.PI * 2; leaf.position.set(Math.cos(a) * 0.66, 0.55 + 1.6, Math.sin(a) * 0.66); leaf.lookAt(Math.cos(a) * 3, 2.2 + 1.5, Math.sin(a) * 3); leaf.rotateX(-0.6); scene.add(leaf); }
// stones + firewood
for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5, st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0x77716a, roughness: 1, flatShading: true }));
  st.position.set(Math.cos(a) * 0.65, 0.25, Math.sin(a) * 0.65); st.scale.y = 1.3; scene.add(st); }
for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.3, 6), new THREE.MeshStandardMaterial({ color: 0x3a2414 })); w.rotation.set(Math.PI / 2, 0, k * 0.7); w.position.y = 0.08; scene.add(w); }

// fire
const NF = Math.floor(700 * Q), fp = new Float32Array(NF * 3), fd = new Float32Array(NF * 3);
for (let i = 0; i < NF; i++) fd.set([Math.random() * 6.28, Math.random(), 0.6 + Math.random() * 0.8], i * 3);
const fireG = new THREE.BufferGeometry(); fireG.setAttribute('position', new THREE.BufferAttribute(fp, 3));
const fireM = new THREE.PointsMaterial({ size: 0.22, map: glowTexture('rgba(255,170,60,1)', 'rgba(255,60,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const fire = new THREE.Points(fireG, fireM); fire.frustumCulled = false; scene.add(fire);

// pongal overflow: frothy rice-milk that bubbles up and runs down the pot
const NO = Math.floor(9000 * Q), oA = new Float32Array(NO * 3);
for (let i = 0; i < NO; i++) oA.set([Math.random() * Math.PI * 2, 0.15 + Math.random() * 0.35, Math.random()], i * 3);
const og = new THREE.BufferGeometry(); og.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NO * 3), 3)); og.setAttribute('aO', new THREE.BufferAttribute(oA, 3));
const OU = { uT: { value: 0 }, uFlow: { value: 0 } };
// potR baked as a small table for the shader
const TBL = 24, table = []; for (let i = 0; i < TBL; i++) table.push(potR(0.02 + i / (TBL - 1) * 1.74));
const overflow = new THREE.Points(og, new THREE.ShaderMaterial({ uniforms: { ...OU, uR: { value: table } }, transparent: true, depthWrite: false,
  vertexShader: `attribute vec3 aO; uniform float uT, uFlow; uniform float uR[${TBL}]; varying float vA;
    float R(float y){ float f = clamp((y-.02)/1.74, 0., 1.)*${(TBL - 1).toFixed(1)}; int i = int(floor(f)); float a = uR[i]; float b = uR[min(i+1, ${TBL - 1})]; return mix(a, b, fract(f)); }
    void main(){ float ph = fract(uT*aO.y*.25 + aO.z); float a = aO.x + sin(aO.z*30.)*.05;
      float lim = uFlow;                                    // how far down the pot the froth has run
      vec3 p;
      if (ph < .25) { float k = ph/.25; float rr = sqrt(fract(aO.z*7.))*.68; p = vec3(cos(a)*rr, 1.76 + .12*sin(k*3.14)*(.5+fract(aO.z*3.)), sin(a)*rr); }
      else { float k = (ph-.25)/.75 * lim; float y = 1.76 - k*1.5; p = vec3(cos(a)*(R(y)+.03), y, sin(a)*(R(y)+.03)); }
      p.y += .55; vA = uFlow > 0. ? 1. - smoothstep(.85, 1., ph) : 0.;
      vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 9./-mv.z; }`,
  fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5 || vA<.01) discard; gl_FragColor = vec4(vec3(.92,.88,.8)*(1.-d*.6), vA); }` }));
overflow.frustumCulled = false; scene.add(overflow);

// sugarcane: two tall stalks crossed behind the pot
for (const s of [-1, 1]) {
  const g = new THREE.Group();
  for (let k = 0; k < 12; k++) { const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.42, 10), new THREE.MeshStandardMaterial({ color: k % 2 ? 0x4b1f3a : 0x5a2648, roughness: 0.4 }));
    seg.position.y = k * 0.44 + 0.21; g.add(seg); const node = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 6, 16), new THREE.MeshStandardMaterial({ color: 0xc9b37a })); node.rotation.x = Math.PI / 2; node.position.y = k * 0.44; g.add(node); }
  for (let k = 0; k < 7; k++) { const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.2), new THREE.MeshStandardMaterial({ color: 0x6a9a3a, side: THREE.DoubleSide })); leaf.position.y = 5.4; leaf.rotation.set(0.9, k * 0.9, 0); leaf.translateY(0.9); g.add(leaf); }
  g.position.set(s * 1.2, 0, -0.9); g.rotation.z = -s * 0.22; scene.add(g);
}

// sun + text
const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,230,160,1)', 'rgba(255,140,40,0)', 128), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sun.scale.setScalar(10); scene.add(sun);
const SUN_END = new THREE.Vector3(-16, 9.5, -45);
photoMorph(ctx, { position: SUN_END.toArray(), width: 9, at: 9.5, dur: 3, count: 9000, size: 0.3, spread: 30 });
let title = null;
(async () => {
  const { points } = await textPoints('பொங்கலோ பொங்கல்!', { font: "700 130px 'Noto Sans Tamil', sans-serif", width: 9, step: 3, maxPoints: 12000 * Q });
  for (let i = 1; i < points.length; i += 3) points[i] += 4.6;
  title = morphPoints(scene, points, { colours: [0xffd23f, 0xffb627, 0xfff1c1], size: 0.06, spread: 10,
    from: () => new THREE.Vector3((Math.random() - 0.5) * 1.2, 2.4 + Math.random() * 0.4, (Math.random() - 0.5) * 1.2) });
})();

ctx.onFrame((t, dt, T) => {
  const dawn = ss(0.5, 12, t);
  skyU.uK.value = dawn; hemi.intensity = lerp(0.2, 1.1, dawn); sunL.intensity = 2.2 * ss(3, 10, t);
  sun.position.set(SUN_END.x, lerp(-4, SUN_END.y, ss(1, 11, t)), SUN_END.z);
  KU.uDraw.value = ss(0.3, 5.5, t) * 1.6;
  const flame = ss(2, 3, t); fireM.opacity = flame; fireL.intensity = flame * (4 + Math.sin(T * 20) * 0.8 + Math.sin(T * 7) * 0.6) * (1 - dawn * 0.5);
  for (let i = 0; i < NF; i++) { const a = fd[i * 3], ph = (T * fd[i * 3 + 2] + fd[i * 3 + 1]) % 1;
    fp.set([Math.cos(a) * 0.35 * (1 - ph), 0.1 + ph * 0.6, Math.sin(a) * 0.35 * (1 - ph)], i * 3); }
  fireG.attributes.position.needsUpdate = true;
  OU.uT.value = T; OU.uFlow.value = ss(5.5, 9, t);
  if (title) { const u = title.userData.u; u.uTime.value = T; u.uK.value = ss(7.5, 10.5, t); }
  if (!ctx.manual) { const a = Math.sin(t * 0.08) * 0.5; const r = lerp(15, 12.5, ss(0, 12, t)); camera.position.set(Math.sin(a) * r, lerp(5.5, 5, ss(0, 12, t)), Math.cos(a) * r); controls.target.set(0, lerp(1.2, 1.8, ss(6, 12, t)), 1.5); }
});
