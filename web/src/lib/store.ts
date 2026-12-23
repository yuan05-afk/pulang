import { useSyncExternalStore } from 'react'
import type { Mine } from './model'
import { VERSION } from './version'

/** Signed out, pets stay in this browser. Signed in, they are kept in the account and a missing pet can be found from any device. */
export type Member = { rescue: string; since: string }
type Saved = { mine: Mine[]; member: Member | null }
type State = Saved & { email: string | null; ready: boolean }
const KEY = `pulang-${VERSION}`, subs = new Set<() => void>()
const read = (): Saved => { try { return { mine: [], member: null, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return { mine: [], member: null } } }
let saved = read(), account: { email: string | null; ready: boolean; pets: Mine[] } = { email: null, ready: false, pets: [] }
const both = (): State => ({ ...saved, mine: account.email ? [...saved.mine.filter(m => m.pet.sample), ...account.pets] : saved.mine, email: account.email, ready: account.ready })
let state = both()
/** A sample pet from the guide never leaves this browser, so it can't show up in other people's searches. */
const here = (id: string) => !account.email || saved.mine.some(m => m.pet.sample && m.pet.id === id)
const tell = () => { state = both(); subs.forEach(f => f()) }
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => state)

function keep(next: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { throw new Error('This browser is out of space. Remove a pet and try again.') }
  saved = next; tell()
}
export const setMember = (member: Member | null) => keep({ ...saved, member })

export async function api<T>(path: string, method = 'GET', send?: object): Promise<T> {
  let r: Response; try { r = await fetch(`/api/${path}`, { method, body: send && JSON.stringify(send), headers: send && { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(25_000) }) } catch { throw new Error('We could not reach Pulang. Check your connection and try again.') }
  const data = await r.json().catch(() => null) as (T & { error?: string }) | null
  if (r.status === 401 && account.email) { account = { email: null, ready: true, pets: [] }; tell(); throw new Error('You were signed out after a while. Please sign in again.') }
  if (!r.ok || !data) throw new Error(data?.error ?? 'Something went wrong on our side. Please try again.')
  return data
}

const fetchPets = async () => (await api<{ pets: Mine[] }>(`pets?model=${VERSION}`)).pets
const upload = ({ pet, vectors }: Mine) => api<{ id: string }>('pets', 'POST', { name: pet.name, kind: pet.kind, about: pet.about, area: pet.area, lost: pet.lost, photos: pet.photos, vectors, model: VERSION })
/** Finds out once, when the site opens, whether someone is signed in. */
export async function openAccount() {
  try { const { email } = await api<{ email: string | null }>('session'); account = { email, ready: true, pets: email ? await fetchPets() : [] } } catch { account = { email: null, ready: true, pets: [] } }
  tell()
}
export const sendCode = (email: string) => api('session', 'POST', { email })
/** Signs in and moves pets added on this device into the account. Says which pets moved, and which could not. */
export async function signIn(email: string, code: string) {
  const me = await api<{ email: string }>('session', 'POST', { email, code }), moved: Mine[] = [], left: string[] = []; let reason = '', pets: Mine[]
  for (const m of saved.mine.filter(m => !m.pet.sample).reverse()) try { await upload(m); keep({ ...saved, mine: saved.mine.filter(x => x !== m) }); moved.push(m) } catch (e) { left.push(m.pet.name); reason = (e as Error).message }
  try { pets = await fetchPets() } catch { throw new Error('You’re signed in, but we could not load your pets. Please reload the page.') }
  account = { email: me.email, ready: true, pets }; tell()
  return { moved, left, reason, pets: pets.length }
}
export async function signOut() { await api('session', 'DELETE', {}); account = { email: null, ready: true, pets: [] }; tell() }

export async function addPet(m: Mine) {
  if (!account.email || m.pet.sample) return keep({ ...saved, mine: [m, ...saved.mine] })
  const { id } = await upload(m); account = { ...account, pets: [{ ...m, pet: { ...m.pet, id } }, ...account.pets] }; tell()
}
export async function setLost(id: string, lost: boolean) {
  const turn = (list: Mine[]) => list.map(m => m.pet.id === id ? { ...m, pet: { ...m.pet, lost } } : m)
  if (here(id)) return keep({ ...saved, mine: turn(saved.mine) })
  await api('pets', 'PATCH', { id, lost }); account = { ...account, pets: turn(account.pets) }; tell()
}
export async function removePet(id: string) {
  if (here(id)) return keep({ ...saved, mine: saved.mine.filter(m => m.pet.id !== id) })
  await api('pets', 'DELETE', { id }); account = { ...account, pets: account.pets.filter(m => m.pet.id !== id) }; tell()
}
