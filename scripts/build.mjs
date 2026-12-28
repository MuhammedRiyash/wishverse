// Generates every HTML page from one list: the hub (/), the section pages (/love, /festivals)
// and one page per experience (/love/garden, /festivals/pongal, ...). Run: node scripts/build.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://wishverse-gold.vercel.app';
const THREE = '0.170.0';

export const SECTIONS = {
  love: { title: 'For the one you love', blurb: 'Gardens that never wilt, roses that bloom in code, letters sealed with wax.', emoji: '💞' },
  festivals: { title: 'For every festival', blurb: 'Pongal mornings, Eid nights, fireworks at midnight and candles to blow out.', emoji: '🪔' },
};
export const PAGES = [
  { s: 'love', slug: 'garden', name: 'Her Garden', emoji: '🌸', desc: 'A heart-shaped meadow of fairy-light flowers; the petals float up into their name or your photo.', grad: ['#ff6fa8', '#5b2bff'], fonts: [] },
  { s: 'love', slug: 'rose-bouquet', name: 'Rose Bouquet', emoji: '🌹', desc: 'Thirty-six roses built from glowing particles bloom in a kraft-paper bouquet.', grad: ['#ff3d6e', '#5a0a1e'], fonts: [] },
  { s: 'love', slug: 'heart', name: 'Heart of Words', emoji: '❤️', desc: 'A beating 3D heart written with “I love you” in 30+ languages.', grad: ['#ff2e55', '#2a0010'], fonts: ['Space+Grotesk:wght@500', 'Noto+Sans:wght@500'] },
  { s: 'love', slug: 'universe', name: 'Universe of “I miss you”', emoji: '🪐', desc: 'Words fly in from deep space and orbit a sun (or your photo).', grad: ['#ff8fc4', '#1a1450'], fonts: [] },
  { s: 'love', slug: 'sakura', name: 'Code Sakura', emoji: '🌳', desc: 'A tree grows out of glowing code, turns to wood, blossoms, then rains petals.', grad: ['#8bff9e', '#ff8fb8'], fonts: [] },
  { s: 'love', slug: 'gypsophila', name: 'Golden Gypsophila', emoji: '🌼', desc: 'Baby’s breath blooms in golden light over a black mirror floor.', grad: ['#ffc98a', '#3a2a10'], fonts: [] },
  { s: 'love', slug: 'letter', name: 'Love Letter Studio', emoji: '💌', desc: 'Write a letter, pick from 8 templates (wax-sealed envelope, parchment, midnight stars…) and send it as a link.', grad: ['#ffd27a', '#ff6fa8'], letter: true },
  { s: 'festivals', slug: 'new-year', name: 'New Year', emoji: '🎆', desc: 'Count down 3, 2, 1 in particles, then the sky over the city explodes in fireworks.', grad: ['#ffd166', '#1b2a6b'], fonts: [] },
  { s: 'festivals', slug: 'pongal', name: 'Pongal', emoji: '🌾', desc: 'Dawn, a kolam that draws itself, sugarcane, and the pot that boils over: Pongalo Pongal!', grad: ['#ffb627', '#d62839'], fonts: ['Noto+Sans+Tamil:wght@700'] },
  { s: 'festivals', slug: 'republic-day', name: 'Republic Day', emoji: '🇮🇳', desc: 'Tricolour jets over India Gate, a glowing Ashoka Chakra and a shower of marigolds.', grad: ['#ff9933', '#138808'], fonts: [] },
  { s: 'festivals', slug: 'independence-day', name: 'Independence Day', emoji: '🪁', desc: 'The flag is hoisted and unfurls in petals while hundreds of kites dance over the fort.', grad: ['#ff9933', '#3a86ff'], fonts: [] },
  { s: 'festivals', slug: 'ramadan', name: 'Ramadan', emoji: '🌙', desc: 'The crescent is sighted, lanterns light up and float into a starry sky.', grad: ['#ffc870', '#1a1450'], fonts: ['Amiri:wght@700'] },
  { s: 'festivals', slug: 'bakrid', name: 'Eid al-Adha (Bakrid)', emoji: '✨', desc: 'A golden rosette of Islamic geometry assembles over desert dunes at dusk.', grad: ['#ffcf6e', '#0f3b3b'], fonts: ['Amiri:wght@700'] },
  { s: 'festivals', slug: 'milad-un-nabi', name: 'Milad-un-Nabi', emoji: '🕌', desc: 'A green dome glows, rays of light rise and thousands of lights drift up.', grad: ['#3ddc84', '#0a2a18'], fonts: ['Amiri:wght@700'] },
  { s: 'festivals', slug: 'christmas', name: 'Christmas', emoji: '🎄', desc: 'A tree written with “Merry Christmas” in 29 languages, lights, gifts and snow.', grad: ['#ff4d4d', '#0b3a1c'], fonts: ['Noto+Serif:wght@600'] },
  { s: 'festivals', slug: 'birthday', name: 'Birthday', emoji: '🎂', desc: 'Make a wish and really blow out the candles (mic!), then confetti, balloons and their name in lights.', grad: ['#ff7ab6', '#7cf0ff'], fonts: [] },
];

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fontsLink = (extra = []) => {
  const fam = ['Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;0,9..144,700;1,9..144,400;1,9..144,500;1,9..144,600', 'Inter:wght@400;500;600;700', ...extra];
  return `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${fam.map((f) => 'family=' + f).join('&')}&display=swap">`;
};
// Fetch three.js, its post-processing chain and our runtime in parallel instead of one import after another.
const CDN = `https://cdn.jsdelivr.net/npm/three@${THREE}`;
const PRELOAD = [`${CDN}/build/three.module.js`,
  ...['controls/OrbitControls', 'postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/UnrealBloomPass', 'postprocessing/OutputPass',
    'postprocessing/Pass', 'postprocessing/ShaderPass', 'postprocessing/MaskPass', 'shaders/CopyShader', 'shaders/LuminosityHighPassShader', 'shaders/OutputShader']
    .map((m) => `${CDN}/examples/jsm/${m}.js`), '/assets/core.js', '/assets/util.js'];
const head = ({ title, desc, path, image, extraFonts = [], css = '/assets/core.css', three = false, scene = '' }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0b0710">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>💞</text></svg>">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Wishverse">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${fontsLink(extraFonts)}
<link rel="stylesheet" href="${css}">
${three ? `<script type="importmap">{ "imports": { "three": "https://cdn.jsdelivr.net/npm/three@${THREE}/build/three.module.js", "three/addons/": "https://cdn.jsdelivr.net/npm/three@${THREE}/examples/jsm/" } }</script>
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
${[...PRELOAD, ...(scene ? [`/scenes/${scene}.js`] : [])].map((u) => `<link rel="modulepreload" href="${u}" crossorigin>`).join('\n')}` : ''}
</head>`;

const out = (path, html) => { const f = join(ROOT, path, 'index.html'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const url = (p) => `/${p.s}/${p.slug}`;
const og = (p) => `/og/${p.s}-${p.slug}.png`;

// ---- experience pages
for (const p of PAGES) {
  if (p.letter) {
    out(url(p), `${head({ title: `${p.name} · Wishverse`, desc: p.desc, path: url(p), image: og(p), css: '/assets/letter.css',
      extraFonts: ['Caveat:wght@400;600', 'IM+Fell+English:ital@0;1', 'Courier+Prime:wght@400;700'] })}
<body>
<div id="app"></div>
<script type="module" src="/assets/letter.js"></script>
</body>
</html>
`);
    continue;
  }
  out(url(p), `${head({ title: `${p.name} · Wishverse`, desc: p.desc, path: url(p), image: og(p), extraFonts: p.fonts, three: true, scene: p.slug })}
<body>
<noscript>This wish needs JavaScript and WebGL.</noscript>
<script type="module" src="/scenes/${p.slug}.js"></script>
</body>
</html>
`);
}

// ---- hub + section pages
const card = (p) => `<a class="xp" href="${url(p)}" style="--a:${p.grad[0]};--b:${p.grad[1]}">
  <span class="glow"></span><span class="emo">${p.emoji}</span>
  <span class="txt"><b>${esc(p.name)}</b><small>${esc(p.desc)}</small></span><span class="go">Open →</span></a>`;
const listPage = ({ title, desc, path, heading, sub, groups }) => `${head({ title, desc, path, image: '/og/home.png', css: '/assets/hub.css' })}
<body>
<canvas id="sky"></canvas>
<header class="top"><a class="brand" href="/">✦ Wishverse</a><nav><a href="/love">Love</a><a href="/festivals">Festivals</a><a href="/love/letter">Love letter</a></nav></header>
<main>
  <section class="hero">
    <p class="eyebrow">${esc(sub)}</p>
    <h1>${heading}</h1>
    <p class="lead">${esc(desc)}</p>
    <ol class="how"><li><b>1</b><span>Pick a wish</span></li><li><b>2</b><span>Tap <em>✦ Make it yours</em>: name, message, photo</span></li><li><b>3</b><span>Share one short link</span></li></ol>
  </section>
  ${groups.map(([k, items]) => `<section class="group" id="${k}"><div class="ghead"><h2>${SECTIONS[k].emoji} ${esc(SECTIONS[k].title)}</h2><a href="/${k}">/${k}</a></div><p>${esc(SECTIONS[k].blurb)}</p>
  <div class="grid">${items.map(card).join('\n')}</div></section>`).join('\n')}
</main>
<script type="module">
import { footer } from '/assets/util.js';
footer({ inline: true });
const c = document.getElementById('sky'), x = c.getContext('2d'); let W, H; const S = Array.from({ length: 220 }, () => [Math.random(), Math.random(), Math.random() * 1.3 + .2, Math.random() * 6]);
const size = () => { W = c.width = innerWidth * devicePixelRatio; H = c.height = innerHeight * devicePixelRatio; }; size(); addEventListener('resize', size);
const loop = (t) => { x.clearRect(0, 0, W, H); for (const [a, b, r, p] of S) { x.globalAlpha = .3 + .7 * Math.abs(Math.sin(t * .0008 + p)); x.fillStyle = '#fff'; x.beginPath(); x.arc(a * W, b * H, r * devicePixelRatio, 0, 7); x.fill(); } requestAnimationFrame(loop); };
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(loop);
</script>
</body>
</html>
`;
const by = (s) => PAGES.filter((p) => p.s === s);
out('/', listPage({ title: 'Wishverse · 3D wishes for the ones you love', desc: 'Interactive 3D greetings for lovers and every festival. Add their name, a message and a photo, then share one link.', path: '/',
  heading: 'Wishes that <em>glow</em>, bloom and fly.', sub: 'made with code, sent with love', groups: [['love', by('love')], ['festivals', by('festivals')]] }));
for (const s of Object.keys(SECTIONS)) out(`/${s}`, listPage({ title: `${SECTIONS[s].title} · Wishverse`, desc: SECTIONS[s].blurb, path: `/${s}`,
  heading: esc(SECTIONS[s].title), sub: `wishverse / ${s}`, groups: [[s, by(s)]] }));

writeFileSync(join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/love', '/festivals', ...PAGES.map(url)].map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`built ${PAGES.length + 3} pages`);
