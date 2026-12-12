/**
 * Shared database for Eventra: one JSON document in Upstash Redis.
 *
 * GET  /api/db?since=<version>  → { version } if unchanged, else { version, db }
 * POST /api/db { base, db }     → compare-and-swap: saved only if `base` is still
 *                                 the latest version, otherwise returns the newer
 *                                 state so the client can replay its change on it.
 */

const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN

const VER = 'eventra:ver'
const DOC = 'eventra:db'
const MAX_BYTES = 900_000

// Atomic compare-and-swap, so two people saving at once never overwrite each other.
const CAS = `
local v = tonumber(redis.call('GET', KEYS[1]) or '0')
if v ~= tonumber(ARGV[1]) then
  return {0, v, redis.call('GET', KEYS[2]) or ''}
end
redis.call('SET', KEYS[2], ARGV[2])
redis.call('SET', KEYS[1], v + 1)
return {1, v + 1}`

async function redis(command) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  })
  const body = await res.json()
  if (body.error) throw new Error(body.error)
  return body.result
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

const looksLikeDB = (d) =>
  d && typeof d === 'object' && ['events', 'registrations', 'announcements', 'notices'].every((k) => Array.isArray(d[k]))

export async function GET(request) {
  if (!REDIS_URL || !REDIS_TOKEN) return json({ error: 'Database not configured' }, 503)
  try {
    const since = Number(new URL(request.url).searchParams.get('since') ?? -1)
    const version = Number((await redis(['GET', VER])) ?? 0)
    if (version === since) return json({ version })
    const [v, raw] = await redis(['MGET', VER, DOC])
    return raw ? json({ version: Number(v), db: JSON.parse(raw) }) : json({ version: 0, db: null })
  } catch (e) {
    return json({ error: String(e.message || e) }, 500)
  }
}

export async function POST(request) {
  if (!REDIS_URL || !REDIS_TOKEN) return json({ error: 'Database not configured' }, 503)
  try {
    const { base, db } = await request.json()
    if (!Number.isInteger(base) || !looksLikeDB(db)) return json({ error: 'Bad request' }, 400)
    const doc = JSON.stringify(db)
    if (doc.length > MAX_BYTES) return json({ error: 'Database too large' }, 413)
    const [ok, version, current] = await redis(['EVAL', CAS, '2', VER, DOC, String(base), doc])
    if (ok === 1) return json({ ok: true, version })
    return json({ ok: false, version, db: current ? JSON.parse(current) : null }, 409)
  } catch (e) {
    return json({ error: String(e.message || e) }, 500)
  }
}
