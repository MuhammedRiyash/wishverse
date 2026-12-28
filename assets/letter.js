// Love letter studio. Write a letter, pick a template, add a photo, share a link.
// The letter is compressed into ?l=..., the photo into the #hash; sharing saves that link privately and sends a short /s/<id> link.
import { shrinkPhoto, footer, shortLink, restoreShortFromQuery } from '/assets/util.js';

const TEMPLATES = [
  { id: 'envelope', name: 'Sealed envelope', note: 'break the wax seal' },
  { id: 'parchment', name: 'Old parchment', note: 'ink on aged paper' },
  { id: 'midnight', name: 'Midnight stars', note: 'gold ink, shooting stars' },
  { id: 'polaroid', name: 'Scrapbook', note: 'polaroid & washi tape' },
  { id: 'petals', name: 'Petal rain', note: 'falling rose petals' },
  { id: 'typewriter', name: 'Typewriter', note: 'typed, key by key' },
  { id: 'aurora', name: 'Aurora', note: 'northern lights' },
  { id: 'minimal', name: 'Minimal', note: 'quiet & elegant' },
];
const DEFAULT = {
  tpl: 'envelope', to: '', from: '', closing: 'Forever yours,', ps: '',
  body: "I've tried to write this a hundred times, and every version ends the same way: with you.\n\nThank you for the ordinary days that feel like holidays, for the way you laugh at my worst jokes, and for making every place feel like home.\n\nI don't need a special day to tell you this, but here it is anyway: I love you, today and every day after.",
};
const MAX = { to: 40, from: 40, closing: 40, ps: 160, body: 2400 };

// ---------------------------------------------------------------- link encoding
const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
async function encode(state) {
  const { photo, ...rest } = state;
  return b64u(await pipe(new TextEncoder().encode(JSON.stringify(rest)), new CompressionStream('deflate-raw')));
}
async function decode(s) {
  const json = new TextDecoder().decode(await pipe(unb64u(s), new DecompressionStream('deflate-raw')));
  const o = JSON.parse(json), out = { ...DEFAULT, photo: '' };
  for (const k of Object.keys(MAX)) if (typeof o[k] === 'string') out[k] = o[k].slice(0, MAX[k]);
  if (TEMPLATES.some((t) => t.id === o.tpl)) out.tpl = o.tpl;
  return out;
}
async function shareUrl(state) {
  const u = new URL(location.pathname, location.origin);
  u.searchParams.set('l', await encode(state));
  if (state.photo) u.hash = 'p=' + state.photo.split(',')[1].replace(/\+/g, '-').replace(/\//g, '_');
  return u.toString();
}
function photoFromHash() {
  const h = new URLSearchParams(location.hash.slice(1)).get('p');
  return h && /^[A-Za-z0-9+/=_-]+$/.test(h) ? 'data:image/jpeg;base64,' + h.replace(/-/g, '+').replace(/_/g, '/') : '';
}

// ---------------------------------------------------------------- rendering
const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const wordsHtml = (s) => esc(s).split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : `<span class="w">${w}</span>`)).join('');

function letterHtml(s, { words = true } = {}) {
  const W = words ? wordsHtml : esc;
  return `${s.photo ? `<img class="photo-in" src="${s.photo}" alt="">` : ''}
    <div class="date">${today}</div>
    <p class="dear">${W(s.to ? `My dearest ${s.to},` : 'My dearest,')}</p>
    <p class="body">${W(s.body)}</p>
    <div class="sign"><span class="closing">${W(s.closing || '')}</span><span class="name">${W(s.from || '')}</span></div>
    ${s.ps ? `<p class="ps">${W('P.S. ' + s.ps)}</p>` : ''}`;
}

let fxStop = () => {};
function render(stage, s, { animate }) {
  fxStop();
  stage.className = `stage tpl-${s.tpl}${animate ? '' : ' instant'}`;
  const typed = s.tpl === 'typewriter';
  let html = '';
  if (s.tpl === 'envelope') {
    html = `<div class="env"><div class="back"></div><div class="paper">${letterHtml(s, { words: false })}</div><div class="front"></div><div class="flap"></div>
      <button class="seal" aria-label="Open the letter">♥</button><div class="tap">tap the seal</div></div>
      <div class="full"><div class="paper">${letterHtml(s)}</div></div>`;
  } else if (s.tpl === 'polaroid') {
    html = `<div class="paper"><div class="tape"></div>${s.photo ? `<div class="pola"><img src="${s.photo}" alt="">${esc(s.to || 'us')} ♥</div>` : ''}
      <span class="doodle" style="left:-26px;top:40%">♡</span><span class="doodle" style="right:20px;bottom:-30px">✿</span>${letterHtml({ ...s, photo: '' })}</div>`;
  } else {
    html = `${s.tpl === 'midnight' ? '<div class="moon"></div>' : ''}<div class="paper">${typed ? letterHtml(s, { words: false }) : letterHtml(s)}${s.tpl === 'parchment' ? '<div class="wax">♥</div>' : ''}</div>`;
  }
  stage.innerHTML = `<canvas class="fx"></canvas>${html}`;
  fxStop = startFx(stage.querySelector('canvas.fx'), s.tpl);

  const reveal = (root, delay = 0) => {
    const ws = [...root.querySelectorAll('.w')];
    if (!animate) { ws.forEach((w) => w.classList.add('in')); return; }
    const step = Math.max(12, Math.min(70, 9000 / ws.length));
    ws.forEach((w, i) => setTimeout(() => w.classList.add('in'), delay + i * step));
  };
  if (s.tpl === 'envelope') {
    const open = () => {
      if (stage.classList.contains('open')) return;
      stage.classList.add('open');
      setTimeout(() => { stage.classList.add('unfold'); reveal(stage.querySelector('.full')); }, animate ? 3600 : 0);
    };
    stage.querySelector('.seal').onclick = open;
    if (!animate) { stage.classList.add('open', 'unfold'); reveal(stage.querySelector('.full')); }
  } else if (typed && animate) typewriter(stage.querySelector('.paper'));
  else reveal(stage, s.tpl === 'parchment' ? 900 : 400);
}

function typewriter(paper) {
  // Walk every text node, empty it, then type it back character by character.
  const nodes = []; const walk = document.createTreeWalker(paper, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) nodes.push([walk.currentNode, walk.currentNode.textContent]);
  nodes.forEach(([n]) => (n.textContent = ''));
  const caret = document.createElement('span'); caret.className = 'caret';
  let i = 0, j = 0, alive = true;
  const tick = () => {
    if (!alive || !paper.isConnected) return;
    if (i >= nodes.length) { caret.remove(); return; }
    const [n, txt] = nodes[i];
    n.parentNode.insertBefore(caret, n.nextSibling);
    n.textContent = txt.slice(0, ++j);
    const ch = txt[j - 1];
    if (j >= txt.length) { i++; j = 0; }
    setTimeout(tick, ch === '\n' ? 260 : /[.,!?]/.test(ch) ? 160 : 22 + Math.random() * 40);
  };
  setTimeout(tick, 600);
  return () => (alive = false);
}

// ---------------------------------------------------------------- background effects
function startFx(canvas, tpl) {
  const x = canvas.getContext('2d'); let raf = 0, W = 0, H = 0, dpr = Math.min(2, devicePixelRatio);
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); const ro = new ResizeObserver(size); ro.observe(canvas);
  const R = Math.random;
  let draw = null;
  if (tpl === 'midnight') {
    const stars = Array.from({ length: 260 }, () => ({ x: R(), y: R(), r: R() * 1.4 + 0.2, p: R() * 6 }));
    let shoot = null;
    draw = (t) => {
      x.clearRect(0, 0, W, H);
      for (const s of stars) { x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0012 + s.p)); x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x * W, s.y * H, s.r, 0, 7); x.fill(); }
      if (!shoot && R() < 0.008) shoot = { x: R() * W, y: R() * H * 0.4, l: 0 };
      if (shoot) { shoot.l += 0.02; const g = x.createLinearGradient(shoot.x, shoot.y, shoot.x - 160, shoot.y - 60); g.addColorStop(0, '#fff'); g.addColorStop(1, 'transparent');
        x.globalAlpha = 1 - shoot.l; x.strokeStyle = g; x.lineWidth = 2; x.beginPath(); x.moveTo(shoot.x, shoot.y); x.lineTo(shoot.x - 160, shoot.y - 60); x.stroke();
        shoot.x += 9; shoot.y += 3.4; if (shoot.l >= 1) shoot = null; }
      x.globalAlpha = 1;
    };
  } else if (tpl === 'petals' || tpl === 'envelope' || tpl === 'polaroid') {
    const cols = tpl === 'polaroid' ? ['#ffb3c8', '#ffd1dc', '#f7a6bd'] : ['#ff4f7e', '#ff7a9c', '#e0284f', '#ffb3c6'];
    const ps = Array.from({ length: tpl === 'petals' ? 70 : 28 }, () => ({ x: R(), y: R() * -1, s: 8 + R() * 12, v: 0.4 + R() * 0.8, a: R() * 6, w: R() * 2, c: cols[(R() * cols.length) | 0] }));
    draw = (t) => {
      x.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.y += p.v / H * 1.6; p.a += 0.02; if (p.y > 1.05) { p.y = -0.05; p.x = R(); }
        const px = p.x * W + Math.sin(t * 0.001 + p.w * 3) * 30, py = p.y * H;
        x.save(); x.translate(px, py); x.rotate(p.a); x.scale(1, Math.abs(Math.cos(p.a * 0.7)) * 0.7 + 0.3);
        x.fillStyle = p.c; x.globalAlpha = 0.85; x.beginPath(); x.moveTo(0, -p.s / 2); x.bezierCurveTo(p.s / 1.6, -p.s / 2, p.s / 2, p.s / 2, 0, p.s / 2); x.bezierCurveTo(-p.s / 2, p.s / 2, -p.s / 1.6, -p.s / 2, 0, -p.s / 2); x.fill(); x.restore();
      }
    };
  } else if (tpl === 'aurora') {
    draw = (t) => {
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      [['rgba(80,255,200,.16)', 0], ['rgba(140,110,255,.14)', 2], ['rgba(60,200,255,.12)', 4]].forEach(([c, o]) => {
        x.fillStyle = c; x.beginPath(); x.moveTo(0, H);
        for (let i = 0; i <= 40; i++) { const px = i / 40 * W, py = H * (0.32 + 0.12 * Math.sin(i * 0.35 + t * 0.0006 + o) + 0.06 * Math.sin(i * 0.9 - t * 0.001 + o)); x.lineTo(px, py); }
        x.lineTo(W, H); x.fill();
      });
      x.globalCompositeOperation = 'source-over';
    };
  } else if (tpl === 'parchment') {
    const em = Array.from({ length: 60 }, () => ({ x: R(), y: R(), v: 0.2 + R() * 0.5, p: R() * 6 }));
    draw = (t) => { x.clearRect(0, 0, W, H); for (const e of em) { e.y -= e.v / H; if (e.y < -0.02) { e.y = 1.02; e.x = R(); }
      x.globalAlpha = 0.4 + 0.4 * Math.sin(t * 0.003 + e.p); x.fillStyle = '#ffb35c'; x.beginPath(); x.arc(e.x * W + Math.sin(t * 0.001 + e.p) * 14, e.y * H, 1.6, 0, 7); x.fill(); } x.globalAlpha = 1; };
  }
  if (draw) { const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}

// ---------------------------------------------------------------- pages
const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

async function viewer(state) {
  document.title = state.to ? `A letter for ${state.to} 💌` : 'A love letter 💌';
  app.innerHTML = `<div class="viewer"><div class="float"><button class="btn" id="again">↻ Read again</button><a class="btn primary" href="/love/letter">✍️ Write your own</a></div><div class="stage"></div></div>`;
  const stage = app.querySelector('.stage');
  render(stage, state, { animate: true });
  footer();
  app.querySelector('#again').onclick = () => render(stage, state, { animate: true });
}

function editor(state) {
  app.innerHTML = `<div class="studio">
    <aside class="panel">
      <header><a class="back" href="/love">← Love</a><a class="back" href="/">All wishes</a></header>
      <h1>Write a <em>love letter</em></h1>
      <p class="lead">Pick a look, write from the heart, then send one short link.</p>
      <div class="field"><span>Template</span></div>
      <div class="tpls">${TEMPLATES.map((t) => `<button class="tpl" data-t="${t.id}"><b>${t.name}</b><small>${t.note}</small></button>`).join('')}</div>
      <div class="two"><label class="field"><span>To</span><input name="to" maxlength="${MAX.to}" placeholder="Their name"></label>
        <label class="field"><span>From</span><input name="from" maxlength="${MAX.from}" placeholder="Your name"></label></div>
      <label class="field"><span>Your letter <b class="count"></b></span><textarea name="body" maxlength="${MAX.body}"></textarea></label>
      <div class="two"><label class="field"><span>Closing</span><input name="closing" maxlength="${MAX.closing}" placeholder="Forever yours,"></label>
        <label class="field"><span>P.S. (optional)</span><input name="ps" maxlength="${MAX.ps}" placeholder="Look under your pillow"></label></div>
      <div class="field"><span>Photo (optional)</span><label class="photo"><img alt=""><b>📷 Add a photo of you two</b><input type="file" accept="image/*"><button class="rm" type="button">Remove</button></label></div>
      <div class="actions"><button class="btn primary" id="share">💌 Share letter</button><div class="sub-actions"><button class="btn" id="copy">Copy link</button><button class="btn" id="wa">WhatsApp</button><a class="btn" id="open" target="_blank" rel="noopener">👀 Preview ↗</a></div></div>
      <div class="linkbox" id="link"></div>
    </aside>
    <main class="preview"><div class="tag">Live preview <button id="play">▶ play animation</button></div><div class="stage"></div></main>
    <button class="btn primary mobile-toggle" id="toggle">👀 Preview</button>
  </div>`;
  const $ = (q) => app.querySelector(q), stage = $('.preview .stage');
  const inputs = [...app.querySelectorAll('.panel input[name], .panel textarea')];
  inputs.forEach((i) => (i.value = state[i.name]));
  const pick = $('.photo'), pickImg = pick.querySelector('img');
  let url = '', timer = 0;
  const refresh = () => {
    app.querySelectorAll('.tpl').forEach((b) => b.classList.toggle('on', b.dataset.t === state.tpl));
    pick.classList.toggle('has', !!state.photo); pickImg.src = state.photo || '';
    $('.count').textContent = `${state.body.length}/${MAX.body}`;
    render(stage, state, { animate: false });
    clearTimeout(timer); $('#link').textContent = 'Preparing your short link…';
    timer = setTimeout(async () => {
      const long = await shareUrl(state); $('#open').href = long;
      url = await shortLink(long); if (long === (await shareUrl(state))) $('#link').textContent = url;
    }, 1800);
  };
  const short = async () => shortLink(await shareUrl(state));
  $('#wa').onclick = async () => {
    const w = window.open('', '_blank');
    const link = `https://wa.me/?text=${encodeURIComponent(`💌 ${state.from ? state.from + ' wrote' : 'Someone wrote'} you a letter: ${await short()}`)}`;
    if (w) w.location = link; else location.href = link;
  };
  inputs.forEach((i) => i.addEventListener('input', () => { state[i.name] = i.value; refresh(); }));
  app.querySelectorAll('.tpl').forEach((b) => (b.onclick = () => { state.tpl = b.dataset.t; refresh(); render(stage, state, { animate: true }); }));
  pick.querySelector('input').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; state.photo = await shrinkPhoto(f, 200, 0.7); e.target.value = ''; refresh(); };
  pick.querySelector('.rm').onclick = (e) => { e.preventDefault(); state.photo = ''; refresh(); };
  $('#play').onclick = () => render(stage, state, { animate: true });
  $('#toggle').onclick = () => { const s = $('.studio'); s.classList.toggle('show-preview'); $('#toggle').textContent = s.classList.contains('show-preview') ? '✍️ Edit' : '👀 Preview'; if (s.classList.contains('show-preview')) render(stage, state, { animate: true }); };
  const toast = (t) => { const b = $('#copy'), o = b.textContent; b.textContent = t; setTimeout(() => (b.textContent = o), 1400); };
  $('#copy').onclick = async () => { await navigator.clipboard.writeText(await short()); toast('Copied ✓'); };
  $('#share').onclick = async () => {
    const u = await short();
    if (navigator.share) { try { await navigator.share({ title: 'A love letter 💌', text: state.to ? `A letter for ${state.to}` : 'A letter for you', url: u }); } catch { /* closed */ } }
    else { await navigator.clipboard.writeText(u); toast('Copied ✓'); }
  };
  refresh();
}

(async () => {
  const l = params.get('l');
  if (l) {
    try { const s = await decode(l); s.photo = photoFromHash(); restoreShortFromQuery(); return viewer(s); }
    catch { /* broken link: fall through to the editor */ }
  }
  footer();
  const tpl = params.get('tpl');
  editor({ ...DEFAULT, tpl: TEMPLATES.some((t) => t.id === tpl) ? tpl : DEFAULT.tpl, photo: '' });
})();
