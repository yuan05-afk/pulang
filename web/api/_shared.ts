import { createHmac } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

const need = (k: string) => { const v = process.env[k]; if (!v) throw new Error(`${k} is not set`); return v }
let db: ReturnType<typeof neon<false, false>> | null = null
export const sql = () => db ??= neon(need('DATABASE_URL'))

/** An error whose message is safe to show to a visitor. */
export class Refusal extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status } }

/** Runs a request and turns every problem into a short JSON answer. */
export const answer = (f: (r: Request) => Promise<unknown>) => async (r: Request) => {
  try { const out = await f(r); return out instanceof Response ? out : Response.json(out ?? { ok: true }, { headers: { 'Cache-Control': 'no-store' } }) }
  catch (e) {
    if (e instanceof Refusal) return Response.json({ error: e.message }, { status: e.status })
    console.error(e); return Response.json({ error: 'Something went wrong on our side. Please try again.' }, { status: 500 })
  }
}

/** Reads a JSON body. Other websites can't send one here: the origin must be our own. */
export async function body(r: Request, max = 1_000_000): Promise<Record<string, unknown>> {
  const from = r.headers.get('origin'), host = r.headers.get('x-forwarded-host') ?? r.headers.get('host')
  if (!from || !URL.canParse(from) || new URL(from).host !== host) throw new Refusal(403, 'This request came from another website.')
  if (!r.headers.get('content-type')?.startsWith('application/json')) throw new Refusal(415, 'Please send JSON.')
  const text = await r.text(); if (text.length > max) throw new Refusal(413, 'That is too large. Please use smaller photos.')
  try { const v = JSON.parse(text); if (v && typeof v === 'object' && !Array.isArray(v)) return v } catch { /* answered below */ }
  throw new Refusal(400, 'We could not read that request.')
}

const secret = (s: string) => createHmac('sha256', need('DATABASE_URL')).update(s).digest('hex').slice(0, 32)
export const visitor = (r: Request) => r.headers.get('x-real-ip') ?? r.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'

/** Allows `max` tries in ten minutes. */
export async function limit(who: string, what: string, max: number) {
  const [{ n }] = await sql()`with old as (delete from requests where at < now() - interval '1 day'), hit as (insert into requests (who, what) values (${secret(who)}, ${what}))
    select count(*)::int n from requests where who = ${secret(who)} and what = ${what} and at > now() - interval '10 minutes'` as { n: number }[]
  if (n >= max) throw new Refusal(429, 'Too many tries. Please wait ten minutes.')
}

/* Sign-in: Neon Auth keeps the accounts. The browser only ever holds one cookie, which scripts can't read. */
const COOKIE = 'pulang', THEIRS = '__Secure-neon-auth.session_token'
const token = (r: Request) => r.headers.get('cookie')?.match(/(?:^|;\s*)pulang=([^;]+)/)?.[1]
export const setCookie = (value: string, seconds: number) => `${COOKIE}=${value}; Path=/api; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`
export async function auth(path: string, r: Request, send?: object) {
  const t = token(r), from = r.headers.get('origin') ?? new URL(r.url).origin
  const res = await fetch(`${need('NEON_AUTH_BASE_URL')}/${path}`, { method: send ? 'POST' : 'GET', body: send && JSON.stringify(send), headers: { 'Content-Type': 'application/json', Origin: from, 'x-forwarded-for': visitor(r), ...t && { Cookie: `${THEIRS}=${t}` } } })
  const session = res.headers.getSetCookie().find(c => c.startsWith(THEIRS + '='))?.slice(THEIRS.length + 1).split(';')[0]
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => null) as { code?: string; user?: { id: string; email: string } } | null, session }
}
export const user = async (r: Request) => token(r) ? (await auth('get-session', r)).data?.user ?? null : null
export async function owner(r: Request) { const u = await user(r); if (!u) throw new Refusal(401, 'Please sign in first.'); return u.id }

/** 192 numbers of length one, as the photo check makes them. */
export function vector(v: unknown) {
  if (!Array.isArray(v) || v.length !== 192 || !v.every(x => typeof x === 'number' && Number.isFinite(x)) || Math.abs(Math.hypot(...v) - 1) > .01) throw new Refusal(400, 'That photo check result is not valid.')
  return JSON.stringify(v)
}
export const text = (v: unknown, max: number) => { if (typeof v !== 'string' || v.trim().length > max) throw new Refusal(400, 'Some of the details are missing or too long.'); return v.trim() }
export const id = (v: unknown) => { if (typeof v !== 'string' || !/^[0-9a-f-]{36}$/.test(v)) throw new Refusal(400, 'We could not find that pet.'); return v }
/** A small JPEG, sent as text. */
export const picture = (v: unknown) => { if (typeof v !== 'string' || v.length > 200_000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(v)) throw new Refusal(400, 'We could not read that photo.'); return v }
