// Shared, three.js-free helpers: photo shrinking and the site footer (used by every page).

/** Shrink any picked image into a small JPEG data URL (fits in a shareable link). */
export function shrinkPhoto(file, max = 128, quality = 0.72) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

const ICONS = {
  mail: '<path d="M3 5h18v14H3z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m3 6 9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  github: '<path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z"/>',
  linkedin: '<path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.84-2.05 3.78-2.05 4.04 0 4.79 2.66 4.79 6.12V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21H9z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.4" cy="6.6" r="1.2" fill="currentColor"/>',
  web: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 3 2.6 15 0 18M12 3c-2.6 3-2.6 15 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/>',
};
const LINKS = [
  ['mail', 'mailto:thisismd.riyash@gmail.com', 'Email thisismd.riyash@gmail.com'],
  ['github', 'https://github.com/MuhammedRiyash', 'GitHub'],
  ['linkedin', 'https://www.linkedin.com/in/muhammedriyash', 'LinkedIn'],
  ['instagram', 'https://www.instagram.com/riyash.x.x/', 'Instagram'],
  ['web', 'https://md-riyash-portfolio.vercel.app/', 'Portfolio'],
];
const CSS = `.wv-foot{position:fixed;left:12px;bottom:10px;z-index:9;display:flex;align-items:center;gap:4px;padding:4px 6px 4px 12px;border-radius:999px;
  background:rgba(10,8,18,.45);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font:500 11px/1 Inter,system-ui,sans-serif;color:rgba(255,255,255,.6)}
.wv-foot a{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;color:rgba(255,255,255,.7);text-decoration:none;transition:.2s}
.wv-foot a:hover{color:#fff;background:rgba(255,255,255,.1)}.wv-foot svg{width:15px;height:15px}
.wv-foot .lic{margin-right:4px;white-space:nowrap}.wv-foot .lic a{display:inline;width:auto;height:auto;color:inherit;text-decoration:underline}
.wv-foot .mail-txt{margin:0 4px 0 0;white-space:nowrap}
.wv-foot.static{position:static;margin:40px auto 24px;width:max-content;max-width:calc(100% - 24px);flex-wrap:wrap;justify-content:center}
@media(max-width:700px){.wv-foot:not(.static) .mail-txt,.wv-foot:not(.static) .lic span{display:none}.wv-foot{bottom:8px;left:8px}}`;

/** Footer with personal email, socials and MIT license. `static` puts it in the page flow instead of fixed. */
export function footer({ inline = false, parent = document.body } = {}) {
  if (!document.getElementById('wv-foot-css')) { const s = document.createElement('style'); s.id = 'wv-foot-css'; s.textContent = CSS; document.head.append(s); }
  const f = document.createElement('footer'); f.className = 'wv-foot' + (inline ? ' static' : '');
  f.innerHTML = `<span class="lic">© ${new Date().getFullYear()} Muhammed Riyash J<span> · <a href="https://github.com/MuhammedRiyash/wishverse/blob/main/LICENSE" target="_blank" rel="noopener">MIT License</a></span></span>
    <span class="mail-txt">thisismd.riyash@gmail.com</span>
    ${LINKS.map(([k, href, label]) => `<a href="${href}" ${k === 'mail' ? '' : 'target="_blank" rel="noopener"'} aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24">${ICONS[k]}</svg></a>`).join('')}`;
  parent.append(f); return f;
}

/** Show the short /s/<id> link in the address bar (keeps the page as it is). */
export function showShortInAddressBar(shortUrl) {
  const m = /\/s\/([A-Za-z0-9]{6,12})$/.exec(shortUrl ?? '');
  if (m) history.replaceState(null, '', `/s/${m[1]}`);
}
/** When the page was opened through a short link (?s=<id>), put the short link back in the address bar. */
export function restoreShortFromQuery() {
  const s = new URLSearchParams(location.search).get('s');
  if (s && /^[A-Za-z0-9]{6,12}$/.test(s)) history.replaceState(null, '', `/s/${s}`);
}

const shortCache = new Map();
/** Turn a long wish link into a short /s/<id> link (saved privately on the server). Falls back to the long link offline. */
export function shortLink(longUrl) {
  const u = new URL(longUrl, location.origin), rel = u.pathname + u.search + u.hash;
  if (!shortCache.has(rel)) {
    shortCache.set(rel, fetch('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: rel }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((j) => j.short)
      .catch(() => { shortCache.delete(rel); return u.toString(); }));
  }
  return shortCache.get(rel);
}
