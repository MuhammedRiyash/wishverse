// POST /api/share { url: "/love/garden?to=...#p=..." } -> { id, short }
// Saves the full wish link (name, message, photo) privately and returns a short /s/<id> link.
import { put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';

const ALLOWED = /^\/(love|festivals)\/[a-z-]+(\?[^\s]*)?(#[^\s]*)?$/;
const MAX = 200000;   // room for a 360px photo in the link's #hash
const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newId = () => [...randomBytes(8)].map((b) => ALPHABET[b % ALPHABET.length]).join('');

export async function POST(request) {
  let url;
  try { ({ url } = await request.json()); } catch { return Response.json({ error: 'bad json' }, { status: 400 }); }
  if (typeof url !== 'string' || url.length > MAX || !ALLOWED.test(url)) return Response.json({ error: 'invalid url' }, { status: 400 });
  const id = newId();
  await put(`links/${id}.json`, JSON.stringify({ url, at: Date.now() }), { access: 'private', contentType: 'application/json', addRandomSuffix: false });
  return Response.json({ id, short: `${new URL(request.url).origin}/s/${id}` });
}
