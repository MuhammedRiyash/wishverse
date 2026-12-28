// GET /s/<id> (rewritten to /api/s?id=<id>) -> 302 to the full wish link.
import { get } from '@vercel/blob';

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const home = new URL('/', request.url);
  if (!/^[A-Za-z0-9]{6,12}$/.test(id)) return Response.redirect(home, 302);
  const res = await get(`links/${id}.json`, { access: 'private' });
  if (!res) return Response.redirect(home, 302);
  const { url } = JSON.parse(await new Response(res.stream).text());
  // tell the page its short id (?s=) so it can show the short link in the address bar
  const hashAt = url.indexOf('#'), base = hashAt < 0 ? url : url.slice(0, hashAt), hash = hashAt < 0 ? '' : url.slice(hashAt);
  const Location = `${base}${base.includes('?') ? '&' : '?'}s=${id}${hash}`;
  return new Response(null, { status: 302, headers: { Location, 'Cache-Control': 'public, max-age=31536000, immutable' } });
}
