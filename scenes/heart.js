// Love heart · TouchDesigner style. A storm of dust gathers into a beating 3D heart whose surface is
// written with "I love you" in many languages; it turns, then crumbles back to dust and rebuilds (loops every 26 s).
// Inspired by "Love Heart · TouchDesigner style" by @arpita_techai.
import { boot, THREE, P, Q, rng, ss, lerp, morphPoints, photoMorph, stars } from '/assets/core.js';

const ctx = boot({
  eyebrow: 'i love you · in every language', title: 'My heart, written in every language',
  accent: '#ff2e55', accent2: '#ff9eb5', background: '#050106', fov: 40, camera: [0, 0.5, 14], bloom: [0.8, 0.5, 0.2],
  revealAt: 9, autoRotate: false, defaultMsg: 'In every language I know, it still means you.', shareText: 'My heart, in every language ❤️',
  photoHint: 'glows inside the heart',
});
const { scene, camera, controls } = ctx;
const R = rng(14);
const sky = stars(scene, 1800, 120);

// implicit heart: (x²+9/4·y²+z²-1)³ - x²z³ - 9/80·y²z³ = 0 (z is up in the formula)
const F = (x, y, z) => (x * x + 2.25 * y * y + z * z - 1) ** 3 - x * x * z ** 3 - 0.1125 * y * y * z ** 3;
function surface(dir) { let lo = 0, hi = 2; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; F(dir.x * m, dir.z * m, dir.y * m) < 0 ? (lo = m) : (hi = m); } return dir.clone().multiplyScalar(lo); }
const S = 3.1;
const N = Math.floor(90000 * Q), target = new Float32Array(N * 3), cols = [];
const red = ['#ff1f4b', '#ff2e63', '#ff4d7a', '#ff8fab', '#c0103a', '#ffd0dc'];
for (let i = 0; i < N; i++) {
  const p = surface(new THREE.Vector3().randomDirection()), shell = R() < 0.82 ? 1 : 0.35 + R() * 0.6;
  target.set([p.x * S * shell, p.y * S * shell + 0.4, p.z * S * shell], i * 3); cols.push(red[i % red.length]);
}
const heart = morphPoints(scene, target, { colours: cols, size: 0.05, spread: 40, wave: 0.02,
  from: () => { const a = R() * Math.PI * 2, r = 6 + R() * 22; return new THREE.Vector3(Math.cos(a) * r, (R() - 0.5) * 3, Math.sin(a) * r); } });
heart.userData.u.uGlow.value = 0.22;

// words on the surface
const PHRASES = ['I love you', 'Je t’aime', 'Te quiero', 'Ti amo', 'Ich liebe dich', 'Eu te amo', '愛してる', '사랑해', '我爱你', 'मैं तुमसे प्यार करता हूँ', 'நான் உன்னை காதலிக்கிறேன்',
  'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ', 'నేను నిన్ను ప్రేమిస్తున్నాను', 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു', 'আমি তোমাকে ভালোবাসি', 'મને તમારાથી પ્રેમ છે', 'میں تم سے محبت کرتا ہوں', 'أحبك', 'Seni seviyorum',
  'Я тебя люблю', 'Σ’αγαπώ', 'Kocham cię', 'Ik hou van jou', 'Jag älskar dig', 'Aku cinta kamu', 'Mahal kita', 'Nakupenda', 'Te iubesc', 'Szeretlek', 'אני אוהב אותך', 'ฉันรักคุณ', 'Anh yêu em'];
if (P.to) PHRASES.push(`${P.to} ♥`, P.to);
const wordsGroup = new THREE.Group(); scene.add(wordsGroup);
const words = [];
for (let i = 0; i < 160 * Q; i++) {
  const text = PHRASES[i % PHRASES.length], c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const x = c.getContext('2d'); x.font = "500 34px 'Space Grotesk', 'Noto Sans', sans-serif"; x.fillStyle = i % 5 ? '#ffd6e0' : '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  const p = surface(new THREE.Vector3().randomDirection()).multiplyScalar(S * 1.04); p.y += 0.4;
  s.position.copy(p); s.scale.set(2.2, 0.275, 1); s.userData = { p, d: R() }; wordsGroup.add(s); words.push(s);
}

photoMorph(ctx, { position: [0, 0.5, 0], width: 2.6, at: 6, dur: 3, count: 6000, size: 0.045, spread: 18 });

const LOOP = 26;
ctx.onFrame((t, dt, T) => {
  sky.userData.u.uTime.value = T;
  const lt = t % LOOP;
  const build = ss(0.5, 6.5, lt), crumble = ss(21, 25.5, lt);
  const u = heart.userData.u; u.uTime.value = T; u.uK.value = build * (1 - crumble);
  const beat = 1 + 0.045 * Math.pow(Math.max(0, Math.sin(T * 5.2)), 12) + 0.03 * Math.pow(Math.max(0, Math.sin(T * 5.2 - 0.7)), 12);
  heart.scale.setScalar(build > 0.95 ? beat : 1); wordsGroup.scale.copy(heart.scale);
  heart.rotation.y = wordsGroup.rotation.y = T * 0.25;
  for (const w of words) w.material.opacity = ss(6 + w.userData.d * 2, 7 + w.userData.d * 2, lt) * (1 - crumble) * 0.9;
  if (!ctx.manual) { const k = ss(0, 8, lt); camera.position.set(Math.sin(T * 0.1) * 2, lerp(4, 0.6, k), lerp(22, 13, k)); controls.target.set(0, 0.4, 0); }
});
