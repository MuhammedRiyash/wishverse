// Wishverse runtime: renderer, bloom, camera, timeline, personalised greeting card and share sheet.
// Every experience page calls boot(config) and then builds its own scene with the returned ctx.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { shrinkPhoto, footer, shortLink, showShortInAddressBar, restoreShortFromQuery } from './util.js';

export { THREE, shrinkPhoto };

const qs = new URLSearchParams(location.search);
const clean = (v, n) => (v || '').trim().slice(0, n);
export const P = { to: clean(qs.get('to'), 40), from: clean(qs.get('from'), 40), msg: clean(qs.get('msg'), 240), photo: '' };
// The photo travels inside the link's #hash as a tiny JPEG: never uploaded anywhere, never sent to the server.
{ const h = new URLSearchParams(location.hash.slice(1)).get('p'); if (h && /^[A-Za-z0-9+/=_-]+$/.test(h)) P.photo = 'data:image/jpeg;base64,' + h.replace(/-/g, '+').replace(/_/g, '/'); }

export const loadImage = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** Turn a photo into coloured points: { points, colours, count }, `width` world units wide, centred on 0. */
export function photoPoints(img, { width = 6, count = 6000, darkCut = 0.06, round = true, grid = 0 } = {}) {
  if (grid) {
    // One point per pixel of a grid-downscaled copy: an evenly packed, sharp picture.
    const W = Math.round(grid), H = Math.round(W * img.height / img.width), c = document.createElement('canvas');
    c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, W, H);
    const px = x.getImageData(0, 0, W, H).data, cell = width / W, pts = new Float32Array(W * H * 3), col = new Float32Array(W * H * 3);
    let n = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4;
      if (round && ((i + 0.5) / W - 0.5) ** 2 + ((j + 0.5) / H - 0.5) ** 2 > 0.25) continue;
      pts.set([(i + 0.5 - W / 2) * cell, (H / 2 - j - 0.5) * cell, 0], n * 3);
      col.set([(px[k] / 255) ** 2.2, (px[k + 1] / 255) ** 2.2, (px[k + 2] / 255) ** 2.2], n * 3); n++;   // sRGB -> linear
    }
    return { points: pts.subarray(0, n * 3), colours: col.subarray(0, n * 3), count: n, cell };
  }
  const W = 140, H = Math.round(W * img.height / img.width), c = document.createElement('canvas');
  c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, W, H);
  const px = x.getImageData(0, 0, W, H).data, pts = [], col = [], s = width / W;
  for (let n = 0; n < count * Q; n++) {
    const u = Math.random(), v = Math.random();
    if (round && (u - 0.5) ** 2 / 0.25 + (v - 0.5) ** 2 / 0.25 > 1) continue;
    const i = (Math.floor(v * H) * W + Math.floor(u * W)) * 4, k = (px[i] + px[i + 1] + px[i + 2]) / 765;
    if (k < darkCut) continue;
    pts.push((u - 0.5) * W * s, (0.5 - v) * H * s, (Math.random() - 0.5) * 0.05);
    col.push((px[i] / 255) ** 1.2, (px[i + 1] / 255) ** 1.2, (px[i + 2] / 255) ** 1.2);
  }
  return { points: new Float32Array(pts), colours: new Float32Array(col), count: pts.length / 3 };
}
export const Q = { high: 1, medium: 0.6, low: 0.35 }[qs.get('q')] ?? (matchMedia('(max-width: 700px)').matches ? 0.6 : 1);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const rng = (s) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function toast(text) {
  let t = document.querySelector('.toast'); if (!t) { t = el('div', 'toast'); document.body.append(t); }
  t.textContent = text; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

/**
 * config: {
 *   eyebrow, title, greeting(to) -> line, defaultMsg, accent, accent2,
 *   background, fog, fov, camera:[x,y,z], target:[x,y,z], bloom:[strength, radius, threshold],
 *   exposure, revealAt (s), cardTop, autoRotate, hint, controls (bool)
 * }
 */
export function boot(cfg) {
  const BASE_PATH = location.pathname;   // the address bar may later show /s/<id> instead
  const fieldNames = (cfg.fields ?? []).map((f) => f.name);
  for (const n of fieldNames) P[n] = clean(qs.get(n), 20);
  const root = document.documentElement.style;
  if (cfg.accent) root.setProperty('--accent', cfg.accent);
  if (cfg.accent2) root.setProperty('--accent2', cfg.accent2);
  document.body.style.background = cfg.background ?? '#000';

  const canvas = el('canvas', 'stage'); document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, Q < 1 ? 1.5 : 2)); renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = cfg.exposure ?? 1;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.background ?? '#000');
  if (cfg.fog) scene.fog = cfg.fog;
  const camera = new THREE.PerspectiveCamera(cfg.fov ?? 45, innerWidth / innerHeight, 0.05, 600);
  // Scenes are framed for landscape. On tall (phone) screens widen the vertical FOV so the
  // same horizontal view fits, instead of cropping the sides.
  const fitFov = () => {
    const base = cfg.fov ?? 45, a = innerWidth / innerHeight, ref = 1.25;
    camera.fov = a >= ref ? base : Math.min(95, 2 * Math.atan(Math.tan(base * Math.PI / 360) * ref / a) * 180 / Math.PI);
    camera.aspect = a; camera.updateProjectionMatrix();
  };
  fitFov();
  camera.position.set(...(cfg.camera ?? [0, 2, 10]));
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.target.set(...(cfg.target ?? [0, 0, 0]));
  controls.autoRotate = !!cfg.autoRotate; controls.autoRotateSpeed = cfg.autoRotateSpeed ?? 0.6;
  controls.minDistance = cfg.minDistance ?? 1; controls.maxDistance = cfg.maxDistance ?? 120;
  // the camera can never dip under the ground
  controls.minPolarAngle = cfg.minPolar ?? 0; controls.maxPolarAngle = cfg.maxPolar ?? Math.PI / 2 - 0.04;
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const [bs, br, bt] = cfg.bloom ?? [0.6, 0.45, 0.6];
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), bs, br, bt); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- chrome
  const veil = el('div', 'veil', `<div><div class="orb" style="margin:auto"></div><p>${esc(cfg.eyebrow ?? 'a little wish')}</p></div>`);
  const tl = el('div', 'chrome tl', `<a class="pill" href="/" aria-label="All wishes">←<span class="lbl"> All wishes</span></a>`);
  const tr = el('div', 'chrome tr');
  const replayBtn = el('button', 'pill icon', '↻'); replayBtn.title = 'Replay (R)';
  const shareBtn = el('button', 'pill cta', '✦ <span class="lbl">Make it yours</span>');
  tr.append(replayBtn, shareBtn);
  const hint = el('div', 'hint', esc(cfg.hint ?? 'drag to look around · scroll to zoom'));
  const credit = el('div', 'credit', cfg.credit ?? '');

  // ---- greeting card
  const card = el('div', 'card' + (cfg.cardTop ? ' top' : ''));
  const renderCard = () => {
    const line = P.to ? (cfg.greeting ? cfg.greeting(P.to) : `Dear ${P.to},`) : '';
    const msg = P.msg || cfg.defaultMsg || '';
    card.innerHTML = `<button class="close" aria-label="Hide">✕</button>
      ${P.photo ? `<img class="avatar" src="${P.photo}" alt="">` : ''}
      <div class="eyebrow">${esc(cfg.eyebrow ?? '')}</div>
      <h1>${esc(cfg.title).replace(/-/g, '\u2011')}</h1>
      ${line ? `<p class="to">${esc(line)}</p>` : ''}
      ${msg ? `<p class="msg">${esc(msg)}</p>` : ''}
      ${P.from ? `<p class="from">— ${esc(P.from)}</p>` : ''}`;
    card.querySelector('.close').onclick = (e) => { e.stopPropagation(); card.classList.add('mini'); };
  };
  renderCard();
  card.addEventListener("click", () => { if (card.classList.contains("mini")) { card.classList.remove("mini"); clearTimeout(ctx._mini); } });

  // ---- share sheet
  const back = el('div', 'sheet-back');
  const sheet = el('div', 'sheet', `
    <h2>Make it yours</h2><p class="sub">Write their name, a note, add a photo. You get one short link to send.</p>
    <label>For<input name="to" maxlength="40" placeholder="Their name"></label>
    <label>From<input name="from" maxlength="40" placeholder="Your name"></label>
    ${(cfg.fields ?? []).map((f) => `<label>${esc(f.label)}<input name="${f.name}" maxlength="${f.max ?? 20}" inputmode="${f.inputmode ?? 'text'}" placeholder="${esc(f.placeholder ?? '')}"></label>`).join('')}
    <label>Message<textarea name="msg" rows="3" maxlength="240" placeholder="${esc(cfg.defaultMsg ?? 'A few words from the heart')}"></textarea></label>
    <label class="photo-pick">Photo <span class="opt">(${esc(cfg.photoHint ?? 'becomes part of the scene')})</span>
      <span class="drop"><img alt=""><b>📷 Choose a photo</b><input type="file" accept="image/*"></span>
      <button type="button" class="rm">Remove photo</button></label>
    <div class="row"><button class="pill cta" data-a="share">Share</button><button class="pill" data-a="copy">Copy link</button><button class="pill" data-a="wa">WhatsApp</button></div>
    <div class="link"></div>`);
  const inputs = [...sheet.querySelectorAll('input[name], textarea[name]')];
  inputs.forEach((i) => (i.value = P[i.name]));
  const linkBox = sheet.querySelector('.link'), wa = sheet.querySelector('[data-a=wa]');
  const shareUrl = () => {
    const u = new URL(BASE_PATH, location.origin);
    for (const k of ['to', 'from', 'msg', ...fieldNames]) if (P[k]) u.searchParams.set(k, P[k]);
    if (P.photo) u.hash = 'p=' + P.photo.split(',')[1].replace(/\+/g, '-').replace(/\//g, '_');
    return u.toString();
  };
  const pick = sheet.querySelector('.photo-pick'), pickImg = pick.querySelector('img');
  const showPick = () => { pick.classList.toggle('has', !!P.photo); pickImg.src = P.photo || ''; };
  showPick();
  pick.querySelector('input').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    P.photo = await shrinkPhoto(f, 360, 0.85); showPick(); sync(); firePhoto(); e.target.value = '';
  };
  pick.querySelector('.rm').onclick = (e) => { e.preventDefault(); P.photo = ''; showPick(); sync(); firePhoto(); };
  // The short link is prepared in the background as soon as the wish stops changing,
  // so Share / Copy / WhatsApp respond instantly when tapped.
  let shortTimer = 0;
  const prepareShort = () => {
    clearTimeout(shortTimer); linkBox.textContent = 'Preparing your short link…';
    const long = shareUrl();
    shortTimer = setTimeout(async () => { const s = await shortLink(long); if (long === shareUrl()) { linkBox.textContent = s; showShortInAddressBar(s); } }, 1500);
  };
  const short = () => shortLink(shareUrl());
  const sync = () => {
    renderCard(); card.classList.remove("mini"); card.classList.add("show");
    if (sheet.classList.contains('open')) prepareShort();
  };
  wa.onclick = async () => {
    const w = window.open('', '_blank');
    const link = `https://wa.me/?text=${encodeURIComponent(`${cfg.shareText ?? cfg.title} ✨ ${await short()}`)}`;
    if (w) w.location = link; else location.href = link;
  };
  inputs.forEach((i) => i.addEventListener('input', () => { P[i.name] = clean(i.value, +i.maxLength); sync(); }));
  // fields that reshape the scene (e.g. the year) rebuild it once the value is final
  for (const f of cfg.fields ?? []) if (f.reload) sheet.querySelector(`[name=${f.name}]`).addEventListener('change', () => {
    if (!f.valid || f.valid(P[f.name])) location.href = shareUrl(); else toast(f.invalidText ?? 'Please check this value');
  });
  const openSheet = (o) => { sheet.classList.toggle('open', o); back.classList.toggle('open', o); if (o) { sync(); prepareShort(); inputs[0].focus(); } };
  shareBtn.onclick = () => openSheet(!sheet.classList.contains('open'));
  back.onclick = () => openSheet(false);
  sheet.querySelector('[data-a=copy]').onclick = async () => { await navigator.clipboard.writeText(await short()); toast('Link copied'); };
  sheet.querySelector('[data-a=share]').onclick = async () => {
    const data = { title: cfg.title, text: cfg.shareText ?? cfg.title, url: await short() };
    if (navigator.share) { try { await navigator.share(data); } catch { /* user closed the share sheet */ } }
    else { await navigator.clipboard.writeText(data.url); toast('Link copied'); }
  };
  sync(); card.classList.remove('show');
  restoreShortFromQuery();

  document.body.append(veil, tl, tr, hint, credit, card, back, sheet);
  footer();

  // ---- timeline
  const frames = [], replays = [], photoFns = [];
  let photoImg = null;
  async function firePhoto(byUser = true) {
    photoImg = P.photo ? await loadImage(P.photo).catch(() => null) : null;
    photoFns.forEach((f) => f(photoImg, byUser));
  }
  let t = 0, last = performance.now(), paused = false, cardShown = false;
  const ctx = {
    THREE, scene, camera, renderer, controls, composer, bloom, canvas, P, Q,
    t: 0, manual: false,
    onFrame: (fn) => frames.push(fn),
    onReplay: (fn) => replays.push(fn),
    /** fn(img|null): called once at start and whenever the photo changes. */
    onPhoto: (fn) => { photoFns.push(fn); fn(photoImg); },
    openSheet: () => openSheet(true),
    replay() { t = 0; ctx.manual = false; cardShown = false; card.classList.remove('show'); replays.forEach((f) => f()); },
    showCard() {
      if (cardShown) return;
      cardShown = true; card.classList.remove('mini'); card.classList.add('show');
      // after a moment the card tucks into a small pill so the scene is fully visible; tap it to read again
      clearTimeout(ctx._mini); ctx._mini = setTimeout(() => { if (!sheet.classList.contains('open')) card.classList.add('mini'); }, cfg.cardFor ?? 5000);
    },
    hideCard() { card.classList.remove('show'); },
    seek(s) { t = s; },
  };
  controls.addEventListener('start', () => (ctx.manual = true));
  replayBtn.onclick = () => ctx.replay();
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('.sheet')) return;
    if (e.key === 'r' || e.key === 'R') ctx.replay();
    if (e.code === 'Space') { paused = !paused; e.preventDefault(); }
  });
  addEventListener('resize', () => {
    fitFov();
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    ctx.onResize?.();
  });
  if (P.photo) firePhoto(false);
  // Story pace: every scene plays a bit quicker than real time (?speed=1 for the original pace).
  const SPEED = Math.min(3, Math.max(0.25, +(qs.get('speed') ?? cfg.speed ?? 1.4) || 1.4));
  const startAt = +(qs.get('t') ?? 0);
  t = startAt;
  let firstFrame = true;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused) t += dt * SPEED;
    ctx.t = t;
    for (const f of frames) f(t, paused ? 0 : dt, now / 1000);
    if (cfg.revealAt != null && t > cfg.revealAt) ctx.showCard();
    controls.update();
    composer.render();
    if (firstFrame) { firstFrame = false; requestAnimationFrame(() => veil.classList.add('gone')); }
  });
  return ctx;
}

// ------------------------------------------------------------------ shared helpers

/** Soft round glow texture. */
export function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 64) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner); g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.45)')); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return new THREE.CanvasTexture(c);
}

/** Sky dome of stars that twinkle. */
export function stars(scene, n = 3000, radius = 150, minY = -1) {
  const p = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection(); if (v.y < minY) v.y = -v.y;
    v.multiplyScalar(radius * (0.8 + Math.random() * 0.4)); p.set([v.x, v.y, v.z], i * 3); r[i] = Math.random();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const u = { uTime: { value: 0 }, uOpacity: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aR; uniform float uTime; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv;
      vA = .45 + .55*sin(uTime*(1.+aR*2.) + aR*40.); gl_PointSize = (1. + aR*2.2); }`,
    fragmentShader: `uniform float uOpacity; varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor = vec4(vec3(1.,.96,.9)*vA*uOpacity*(1.-d*2.), 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); pts.userData.u = u; return pts;
}

/**
 * Sample a string into points (canvas text -> filled pixels), centred, `width` world units wide.
 * Returns { points: Float32Array (x,y,0 triples), count }.
 */
export async function textPoints(text, { font = '600 140px Fraunces, serif', width = 10, step = 3, jitter = 0.02, maxPoints = 20000 } = {}) {
  try { await document.fonts.load(font, text); } catch { /* fall back to the default font */ }
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
  x.font = font; const m = x.measureText(text);
  const fs = parseFloat(font.match(/(\d+)px/)[1]);
  c.width = Math.ceil(m.width + 20); c.height = Math.ceil(fs * 1.5);
  x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(text, 10, c.height / 2);
  const d = x.getImageData(0, 0, c.width, c.height).data, out = [];
  for (let y = 0; y < c.height; y += step) for (let i = 0; i < c.width; i += step) if (d[(y * c.width + i) * 4 + 3] > 140) out.push(i, y);
  let n = out.length / 2; const keep = Math.min(1, maxPoints / n);
  const s = width / c.width, pts = [];
  for (let k = 0; k < n; k++) if (Math.random() < keep)
    pts.push((out[k * 2] - c.width / 2) * s + (Math.random() - 0.5) * jitter, -(out[k * 2 + 1] - c.height / 2) * s + (Math.random() - 0.5) * jitter, (Math.random() - 0.5) * jitter);
  return { points: new Float32Array(pts), count: pts.length / 3 };
}

/** A pooled firework system: launch(origin, colours) bursts into a glowing sphere that falls and fades. */
export function fireworks(scene, { pool = 60000, size = 0.16, gravity = 2.2 } = {}) {
  pool = Math.floor(pool * Q);
  const pos = new Float32Array(pool * 3), vel = new Float32Array(pool * 3), col = new Float32Array(pool * 3), born = new Float32Array(pool).fill(-99), life = new Float32Array(pool).fill(1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aBorn', new THREE.BufferAttribute(born, 1)); g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  const u = { uTime: { value: 0 }, uSize: { value: size * innerHeight } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aBorn, aLife; uniform float uTime, uSize; varying vec3 vC; varying float vA;
      void main(){ float age = (uTime - aBorn)/aLife; vA = age<0.||age>1. ? 0. : pow(1.-age,1.6) * (0.75 + 0.25*sin(uTime*40.+aBorn*90.+position.x*30.));
        vC = mix(vec3(1.,.95,.85), color, smoothstep(0.,.18,age));
        vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = vA>0. ? uSize*(1.-age*.5)/-mv.z : 0.; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor = vec4(vC*vA*(exp(-d*d*4.)*1.6), 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  let head = 0, now = 0;
  const rockets = [];
  const tmp = new THREE.Color();
  function burst(o, colours, n = 900, speed = 5, shape = 'sphere') {
    n = Math.floor(n * Q);
    for (let k = 0; k < n; k++) {
      const i = head; head = (head + 1) % pool;
      let v;
      if (shape === 'heart') {
        const a = Math.random() * Math.PI * 2, hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        v = new THREE.Vector3(hx / 16, hy / 16, (Math.random() - 0.5) * 0.2).multiplyScalar(speed * (0.92 + Math.random() * 0.08));
      } else if (shape === 'ring') {
        const a = Math.random() * Math.PI * 2; v = new THREE.Vector3(Math.cos(a), Math.sin(a), (Math.random() - 0.5) * 0.1).multiplyScalar(speed);
      } else v = new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.55 + Math.random() * 0.45));
      pos.set([o.x, o.y, o.z], i * 3); vel.set([v.x, v.y, v.z], i * 3);
      tmp.set(colours[k % colours.length]).toArray(col, i * 3); born[i] = now; life[i] = 1.6 + Math.random() * 1.2;
    }
    g.attributes.color.needsUpdate = g.attributes.aBorn.needsUpdate = g.attributes.aLife.needsUpdate = true;
  }
  function launch(from, to, colours, opts = {}) { rockets.push({ p: from.clone(), to: to.clone(), v: to.clone().sub(from).multiplyScalar(1 / (opts.flight ?? 1.4)), left: opts.flight ?? 1.4, colours, opts }); }
  function update(dt) {
    now += dt; u.uTime.value = now;
    const drag = Math.exp(-1.6 * dt);
    for (let i = 0; i < pool; i++) {
      if (now - born[i] > life[i]) continue;
      const j = i * 3; vel[j] *= drag; vel[j + 1] = vel[j + 1] * drag - gravity * dt; vel[j + 2] *= drag;
      pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
    }
    for (let r = rockets.length - 1; r >= 0; r--) {
      const k = rockets[r]; k.left -= dt; k.p.addScaledVector(k.v, dt);
      // trail sparks
      const i = head; head = (head + 1) % pool; pos.set([k.p.x, k.p.y, k.p.z], i * 3); vel.set([(Math.random() - 0.5) * 0.3, -0.5, (Math.random() - 0.5) * 0.3], i * 3);
      tmp.set(0xffd9a0).toArray(col, i * 3); born[i] = now; life[i] = 0.5;
      g.attributes.color.needsUpdate = g.attributes.aBorn.needsUpdate = g.attributes.aLife.needsUpdate = true;
      if (k.left <= 0) { burst(k.to, k.colours, k.opts.n, k.opts.speed, k.opts.shape); rockets.splice(r, 1); }
    }
    g.attributes.position.needsUpdate = true;
  }
  return { burst, launch, update, points: pts, resize: () => (u.uSize.value = size * innerHeight) };
}

/** Particles that travel from scattered positions into a target shape: progress via uniform uK (0..1). */
export function morphPoints(scene, target, { colours = [0xffffff], size = 0.08, spread = 30, from = null, wave = 0.15 } = {}) {
  const n = target.length / 3, start = new Float32Array(n * 3), col = new Float32Array(n * 3), rnd = new Float32Array(n), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = from ? from(i) : new THREE.Vector3().randomDirection().multiplyScalar(spread * (0.4 + Math.random() * 0.6));
    start.set([v.x, v.y, v.z], i * 3); c.set(colours[i % colours.length]).toArray(col, i * 3); rnd[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(target, 3)); g.setAttribute('aStart', new THREE.BufferAttribute(start, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
  const u = { uK: { value: 0 }, uTime: { value: 0 }, uSize: { value: size * innerHeight }, uWave: { value: wave }, uGlow: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aStart; attribute float aR; uniform float uK, uTime, uSize, uWave; varying vec3 vC; varying float vA;
      void main(){ float k = smoothstep(aR*.45, aR*.45+.55, uK); float e = 1.-pow(1.-k,3.);
        vec3 mid = mix(aStart, position, .5) + vec3(sin(aR*40.)*2., 2.5, cos(aR*30.)*2.)*(1.-abs(e*2.-1.));
        vec3 p = mix(mix(aStart, mid, e), mix(mid, position, e), e);
        p += vec3(0., sin(uTime*2.+position.x*1.3+aR*6.)*uWave*e, cos(uTime*1.7+position.y+aR*4.)*uWave*e);
        vC = color; vA = .35 + .65*e;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv; gl_PointSize = uSize*(.6+aR*.8)/-mv.z; }`,
    fragmentShader: `uniform float uGlow; varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; if(d>1.) discard;
      gl_FragColor = vec4(vC*vA*uGlow*(exp(-d*d*3.)), 1.); }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); pts.userData.u = u; return pts;
}

/**
 * The shared photo moment: when the link carries a photo, thousands of particles fly in and
 * assemble it (round, glowing) at `position`, between `at` and `at + dur` seconds.
 * opts.face(obj, camera) keeps it turned toward the viewer (default on).
 */
export function photoMorph(ctx, { position = [0, 3, 0], width = 4, at = 8, dur = 3.5, count = 9000, size = 0.07, spread = 25, face = true, round = true } = {}) {
  const group = new THREE.Group(); group.position.set(...position); ctx.scene.add(group);
  let pts = null;
  ctx.onPhoto((img) => {
    if (pts) { group.remove(pts); pts.geometry.dispose(); pts = null; }
    if (!img) return;
    const p = photoPoints(img, { width, count, round, darkCut: 0.02 });
    pts = morphPoints(group, p.points, { size, spread, wave: 0.03 });
    pts.geometry.setAttribute('color', new THREE.BufferAttribute(p.colours, 3));
  });
  ctx.onFrame((t, dt, T) => {
    if (!pts) return;
    pts.userData.u.uK.value = ss(at, at + dur, t); pts.userData.u.uTime.value = T;
    if (face) group.quaternion.copy(ctx.camera.quaternion);
  });
  return group;
}
