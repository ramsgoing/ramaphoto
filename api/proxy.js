// Proxy tipis: browser -> ramaphoto.vercel.app/api/* -> Cloudflare Worker.
// Dipakai karena sebagian jaringan/operator memblokir domain *.workers.dev.
// vercel.json menulis ulang /api/<path> menjadi /api/proxy?p=<path>.
export const config = { runtime: 'edge' };

const ORIGIN = 'https://rams-gallery.ramsgallery.workers.dev';

export default async function handler(req) {
  const u = new URL(req.url);
  const path = '/' + (u.searchParams.get('p') || '').replace(/^\/+/, '');
  u.searchParams.delete('p');

  const h = new Headers(req.headers);
  h.delete('host'); h.delete('x-proxy-secret'); h.delete('x-client-ip');
  // IP asli pengunjung diteruskan ke Worker (untuk batas kode & kuota gratis per IP).
  // Worker hanya percaya header ini kalau x-proxy-secret cocok.
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
  if (ip) h.set('x-client-ip', ip);
  if (process.env.PROXY_SECRET) h.set('x-proxy-secret', process.env.PROXY_SECRET);

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  let r;
  try {
    r = await fetch(ORIGIN + path + u.search, {
      method: req.method, headers: h, redirect: 'manual',
      ...(hasBody ? { body: req.body, duplex: 'half' } : {}),
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Server foto tidak bisa dihubungi' }), { status: 502, headers: { 'content-type': 'application/json' } });
  }
  const out = new Headers(r.headers);
  out.delete('content-encoding'); out.delete('content-length');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: out });
}
