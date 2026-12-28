// Shared pieces for Ramadan, Eid al-Adha and Milad-un-Nabi: crescent, lanterns, mosque skyline, geometric star patterns.
import { THREE, glowTexture } from '/assets/core.js';

/** A glowing crescent moon (shader: one disc minus an offset disc). */
export function crescent(size = 6, color = 0xfff1c4) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size * 2.4, size * 2.4), new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uO: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec2 vUv; void main(){ vec2 p = vUv*1.2;
      float a = length(p) - .8, b = length(p - vec2(.34,.2)) - .68;
      float shape = max(a, -b); float body = smoothstep(.01, -.01, shape); float glow = exp(-max(shape,0.)*7.)*.55;
      gl_FragColor = vec4(uC*(body*1.2 + glow), 1.)*uO; }` }));
  return m;
}

/** Eight-point star outline texture used for patterns and lantern panels. */
export function starPatternTexture(color = '#ffd27a', bg = 'rgba(0,0,0,0)', cells = 4) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 512);
  const s = 512 / cells; x.strokeStyle = color; x.lineWidth = 3;
  for (let i = 0; i <= cells; i++) for (let j = 0; j <= cells; j++) {
    const cx = i * s, cy = j * s, r = s * 0.42;
    for (const rot of [0, Math.PI / 4]) { x.beginPath(); for (let k = 0; k < 4; k++) { const a = rot + k * Math.PI / 2; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); x.stroke(); }
    x.beginPath(); x.arc(cx, cy, r * 0.35, 0, Math.PI * 2); x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** A Fanous-style lantern: brass cap and base, glowing patterned glass, a candle glow. */
const lanternTex = starPatternTexture('#3a1f05', 'rgba(255,200,120,1)', 2);
export function lantern(glass = 0xffb347, scale = 1) {
  const g = new THREE.Group(), brass = new THREE.MeshStandardMaterial({ color: 0xc89b3c, metalness: 0.85, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 1.1, 8, 1, true), new THREE.MeshBasicMaterial({ map: lanternTex, color: glass, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }));
  g.add(body);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.55, 8), brass); cap.position.y = 0.83; g.add(cap);
  const top = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), brass); top.position.y = 1.18; g.add(top);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.22, 8), brass); base.position.y = -0.66; g.add(base);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,190,90,1)', 'rgba(255,120,20,0)'), blending: THREE.AdditiveBlending, depthWrite: false, color: glass }));
  glow.scale.setScalar(3.2); g.add(glow);
  g.scale.setScalar(scale); g.userData.glow = glow; return g;
}

/** A mosque skyline: central dome, side domes, minarets, warm windows. Returns a Group. */
export function mosque({ color = 0x14102a, dome = 0x1d1838, lit = 0xffc870, domeColor = null } = {}) {
  const g = new THREE.Group(), wall = new THREE.MeshStandardMaterial({ color, roughness: 0.8 }), dm = new THREE.MeshStandardMaterial({ color: domeColor ?? dome, roughness: 0.5, metalness: 0.2 });
  const winM = new THREE.MeshBasicMaterial({ color: lit });
  const base = new THREE.Mesh(new THREE.BoxGeometry(20, 6, 8), wall); base.position.y = 3; g.add(base);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 2.5, 24), wall); drum.position.y = 7.2; g.add(drum);
  const big = new THREE.Mesh(new THREE.SphereGeometry(4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 1.8), dm); big.position.y = 8.2; big.scale.y = 1.25; g.add(big);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.9, roughness: 0.2 })); fin.position.y = 14.2; g.add(fin);
  for (const s of [-1, 1]) {
    const sd = new THREE.Mesh(new THREE.SphereGeometry(2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), dm); sd.position.set(s * 6.5, 6, 0); g.add(sd);
    const mn = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 17, 12), wall); mn.position.set(s * 11.5, 8.5, 0); g.add(mn);
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.35, 12), wall); bal.position.set(s * 11.5, 13, 0); g.add(bal);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 2.6, 12), dm); cone.position.set(s * 11.5, 18.3, 0); g.add(cone);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 20), winM); ring.rotation.x = Math.PI / 2; ring.position.set(s * 11.5, 15, 0); g.add(ring);
  }
  // arched windows
  const arch = new THREE.Shape(); arch.moveTo(-0.35, 0); arch.lineTo(-0.35, 0.9); arch.absarc(0, 0.9, 0.35, Math.PI, 0, true); arch.lineTo(0.35, 0); arch.closePath();
  const ag = new THREE.ShapeGeometry(arch);
  for (let i = -6; i <= 6; i++) { if (i === 0) continue; const w = new THREE.Mesh(ag, winM); w.position.set(i * 1.4, 2.4, 4.01); g.add(w); }
  const door = new THREE.Mesh(ag, winM); door.scale.set(2.4, 2.6, 1); door.position.set(0, 0, 4.02); g.add(door);
  return g;
}
