# ✦ Wishverse

Interactive 3D wishes for the people you love and for every festival. Pick a wish, tap **✦ Make it yours**, add their name, a message and a photo, then share one link.

**Live:** https://wishverse-gold.vercel.app

## Every wish has its own link

| Love (`/love`) | Festivals (`/festivals`) |
|---|---|
| [`/love/garden`](https://wishverse-gold.vercel.app/love/garden): Her Garden 🌸 | [`/festivals/new-year`](https://wishverse-gold.vercel.app/festivals/new-year) 🎆 |
| [`/love/rose-bouquet`](https://wishverse-gold.vercel.app/love/rose-bouquet): particle roses 🌹 | [`/festivals/pongal`](https://wishverse-gold.vercel.app/festivals/pongal) 🌾 |
| [`/love/heart`](https://wishverse-gold.vercel.app/love/heart): heart of words ❤️ | [`/festivals/republic-day`](https://wishverse-gold.vercel.app/festivals/republic-day) 🇮🇳 |
| [`/love/universe`](https://wishverse-gold.vercel.app/love/universe): “I miss you” orbits 🪐 | [`/festivals/independence-day`](https://wishverse-gold.vercel.app/festivals/independence-day) 🪁 |
| [`/love/sakura`](https://wishverse-gold.vercel.app/love/sakura): Code Sakura 🌳 | [`/festivals/ramadan`](https://wishverse-gold.vercel.app/festivals/ramadan) 🌙 |
| [`/love/gypsophila`](https://wishverse-gold.vercel.app/love/gypsophila): golden flowers 🌼 | [`/festivals/bakrid`](https://wishverse-gold.vercel.app/festivals/bakrid) ✨ |
| [`/love/letter`](https://wishverse-gold.vercel.app/love/letter): love letter studio, 8 templates 💌 | [`/festivals/milad-un-nabi`](https://wishverse-gold.vercel.app/festivals/milad-un-nabi) 🕌 |
| | [`/festivals/christmas`](https://wishverse-gold.vercel.app/festivals/christmas) 🎄 |
| | [`/festivals/birthday`](https://wishverse-gold.vercel.app/festivals/birthday): blow the candles into your mic 🎂 |

## Personalise and share
- `?to=Ayesha&from=Riyash&msg=...` sets the name, the sender and the message.
- Sharing gives a short link (`/s/<id>`). The full wish (name, message, small photo) is saved privately in Vercel Blob and the short link redirects to it.
- Love letters are compressed into `?l=...`.
- `?q=medium` or `?q=low` reduces particle counts on slow devices. `?t=10` jumps to second 10. **R** replays the animation, **Space** pauses it.

## Run locally
Plain static files; three.js loads from a CDN, so there is nothing to install.
```bash
npx serve .            # or any static server
node scripts/build.mjs # regenerate the HTML pages after editing scripts/build.mjs
```

## Layout
- `assets/core.js`: renderer, bloom, timeline, greeting card, share sheet, photo-to-particles helpers
- `assets/letter.js`: the love letter studio
- `assets/util.js`: the footer and photo shrinking
- `scenes/*.js`: one file per wish
- `scripts/build.mjs`: generates every page and its share-preview tags

## Credits
The garden, the Christmas tree, Code Sakura, the golden gypsophila, the "I miss you" universe, the heart and the rose bouquet are inspired by, and partly adapted from, the creative-code reels by [@arpita_techai](https://instagram.com/arpita_techai).

## License
[MIT](LICENSE) © 2026 Muhammed Riyash J · thisismd.riyash@gmail.com · [GitHub](https://github.com/MuhammedRiyash) · [LinkedIn](https://www.linkedin.com/in/muhammedriyash) · [Instagram](https://www.instagram.com/riyash.x.x/)
