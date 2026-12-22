/**
 * Relay for "Import from UID". Browsers may not read enka.network from another
 * website, so the site asks this Cloudflare Worker, which asks Enka.Network.
 * It only answers the site below and only passes on player profiles.
 */
const allowedOrigins = [
  'https://thrain-zero.github.io',
  'http://localhost:4200', // yarn dev
  'http://localhost:4310', // yarn preview
]
const uidPath = /^\/((?:1\d|[1-9])\d{8})$/
const minCache = 60 // seconds

export default {
  async fetch(request, _env, ctx) {
    const origin = request.headers.get('Origin') ?? ''
    if (!allowedOrigins.includes(origin))
      return new Response('Not allowed', { status: 403 })
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Content-Type': 'application/json',
      Vary: 'Origin',
    }
    const reply = (status, body = '{}') => new Response(body, { status, headers })

    if (request.method === 'OPTIONS')
      return new Response(null, {
        status: 204,
        headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' },
      })
    if (request.method !== 'GET') return reply(405)
    const uid = new URL(request.url).pathname.match(uidPath)?.[1]
    if (!uid) return reply(400)

    // Repeated requests for one player are answered from the cache, as
    // Enka.Network asks. "ttl" says how long its answer stays the same.
    const cache = caches.default
    const cacheKey = new Request(`https://uid-relay.cache/${uid}`)
    const cached = await cache.match(cacheKey)
    if (cached) return reply(200, await cached.text())

    let upstream
    try {
      upstream = await fetch(`https://enka.network/api/uid/${uid}`, {
        headers: { 'User-Agent': 'genshin-uid-relay/1.0' },
        signal: AbortSignal.timeout(15000),
      })
    } catch {
      return reply(504)
    }
    if (!upstream.ok) return reply(upstream.status)

    const body = await upstream.text()
    let ttl = minCache
    try {
      ttl = Math.max(minCache, Number(JSON.parse(body).ttl) || 0)
    } catch {
      return reply(502)
    }
    ctx.waitUntil(
      cache.put(
        cacheKey,
        new Response(body, { headers: { 'Cache-Control': `max-age=${ttl}` } })
      )
    )
    return reply(200, body)
  },
}
