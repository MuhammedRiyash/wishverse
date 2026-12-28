// I miss you · a universe of words. Every dot of every orbit is "I miss you" in another language;
// they fly in from deep space and settle into rings around a sun (or around their photo).
// Based on "I miss you · a universe of words" by @arpita_techai.
import { boot, THREE, P, Q, stars, glowTexture, photoMorph, ss } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'a universe of words', title: 'Every orbit says I miss you',
  accent: '#ff8fc4', accent2: '#ffc27a', background: '#020208', fov: 50, camera: [0, 30, 58], bloom: [0.9, 0.5, 0.2],
  revealAt: 7, defaultMsg: 'The distance is just space between two orbits.', shareText: 'I made you a universe ✨',
  autoRotate: true, autoRotateSpeed: 0.35, photoHint: 'it becomes the sun',
});
const { scene, camera, controls } = ctx;

const PHRASES = ['I miss you', 'मुझे तुम्हारी याद आती है', 'உன்னை மிஸ் பண்றேன்', 'তোমাকে মনে পড়ে', 'Te extraño', 'Tu me manques', 'Mi manchi', '보고 싶어', '会いたい', 'Ich vermisse dich', 'Seni özledim', 'میں تمہیں یاد کرتا ہوں', 'أشتاق إليك', 'നിന്നെ മിസ് ചെയ്യുന്നു'];
if (P.to) PHRASES.push(P.to, `${P.to} ♥`, P.to);
const RINGS = [8, 13, 19, 26, 34], PER_RING = Math.floor(150 * Q);
const sky = stars(scene, 4000, 300);

const sun = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffa040 })); scene.add(sun);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,190,110,1)', 'rgba(255,120,80,0)', 128), blending: THREE.AdditiveBlending, depthWrite: false }));
glow.scale.setScalar(22); scene.add(glow);
// faint orbit lines
for (const r of RINGS) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.03, r + 0.03, 160), new THREE.MeshBasicMaterial({ color: 0xff9cc8, transparent: true, opacity: 0.08, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
}

const palette = ['#ffd1e6', '#ffe6b8', '#ffb3d1', '#e7c8ff', '#bfe3ff'];
const textures = PHRASES.filter(Boolean).map((p, i) => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  x.font = `${p === P.to || p.startsWith(P.to + ' ') && P.to ? 'italic 600' : '500'} 40px Fraunces, 'Noto Sans', serif`;
  x.fillStyle = palette[i % palette.length]; x.textBaseline = 'middle'; x.fillText(p, 8, 34);
  const t = new THREE.CanvasTexture(c); t.userData.w = Math.min(1, (x.measureText(p).width + 16) / 512); return t;
});
document.fonts.ready.then(() => textures.forEach((t) => (t.needsUpdate = true)));

const words = [];
RINGS.forEach((r, ri) => {
  for (let k = 0; k < PER_RING; k++) {
    const tex = textures[Math.floor(Math.random() * textures.length)];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }));
    s.scale.set(4, 0.5, 1); s.center.set(0.5 * tex.userData.w, 0.5);
    const start = new THREE.Vector3().randomDirection().multiplyScalar(110 + Math.random() * 60);
    words.push({ s, r, a: (k / PER_RING) * Math.PI * 2, tilt: (Math.random() - 0.5) * 0.8, start, delay: 0.6 + ri * 0.45 + Math.random() * 1.4 });
    s.position.copy(start); scene.add(s);
  }
});

let hasPhoto = false;
ctx.onPhoto((img) => (hasPhoto = !!img));
photoMorph(ctx, { position: [0, 0, 0], width: 7, at: 3.5, dur: 3, count: 9000, size: 0.12, spread: 60 });

const target = new THREE.Vector3();
ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T;
  const sunK = hasPhoto ? 1 - ss(3, 5, t) : 1;
  sun.scale.setScalar(Math.max(0.001, sunK)); glow.material.opacity = 0.35 + 0.65 * sunK;
  for (const w of words) {
    const ang = w.a + T * 0.4 / Math.pow(w.r, 0.8);
    target.set(Math.cos(ang) * w.r, Math.sin(ang * 2) * w.tilt, Math.sin(ang) * w.r);
    const k = ss(0, 1, (t - w.delay) / 2.6), e = 1 - Math.pow(1 - k, 3);
    w.s.position.lerpVectors(w.start, target, e);
  }
  if (!ctx.manual) { const k = ss(0, 7, t); camera.position.y = 30 - 14 * k; }
});
