import { useSyncExternalStore } from 'react'
import { PhotoError } from './photo'
import { pixels } from './pixels'
import { api } from './store'
import { VERSION } from './version'

export type Pet = { id: string; name: string; kind: 'dog' | 'cat'; about: string; area: string; photos: string[]; lost: boolean; mine?: boolean; sample?: boolean }
export type Match = { pet: Pet; score: number; photo: string; level: 'strong' | 'possible' }
export type Mine = { pet: Pet; vectors: number[][] }
export type Step = 'load' | 'find' | 'read' | 'compare'
type Shared = { count: Record<Pet['kind'], number>; near: { pet: Pet; photo: string; score: number }[] }
type Cut = { pets: number; strong: number; min: number }
type Meta = { dim: number; cuts: Record<Pet['kind'], Cut[]>; lead: Record<Pet['kind'], number>; pets: Pet[]; vectors: { pet: string; photo: string }[] }

export const about = (p: Pet) => [p.about, p.area].filter(Boolean).map(t => t.replace(/\.$/, '') + '.').join(' ')

/** Says what really went wrong: the connection, or a browser that cannot run the check. */
const sorry = (e: string) => new PhotoError(!navigator.onLine || /could not load|fetch|load failed|network|imported module/i.test(e) ? 'The photo check did not finish loading. Check your connection and try again.' : 'This browser could not run the photo check. Please update it, or try another browser.')
let worker: Worker | null = null, next = 0, loaded = 0
const subs = new Set<() => void>()
/** How much of the photo checker is here, from 0 to 1. */
export const useProgress = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => loaded)
const waiting = new Map<number, { ok: (v: Float32Array | null) => void; no: (e: Error) => void; step?: (s: Step) => void }>()
/** Late news from a stopped worker must not reach the next one. */
function stop() { if (worker) { worker.onmessage = worker.onerror = null; worker.terminate(); worker = null } }
function ask(img: ImageBitmap | null, step?: (s: Step) => void) {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => { if (data.loaded !== undefined) { loaded = data.loaded; subs.forEach(f => f()); return } const w = waiting.get(data.id); if (!w) return; if (data.step) { w.step?.(data.step); return } waiting.delete(data.id); if (!data.error) { w.ok(data.vector); return } console.warn('photo check:', data.error); w.no(sorry(data.error)); if (!waiting.size) stop() } // the engine cannot start twice in one worker
    worker.onerror = () => { waiting.forEach(w => w.no(new PhotoError('The photo check stopped. Please try again.'))); waiting.clear(); stop() }
  }
  const id = next++
  return new Promise<Float32Array | null>((ok, no) => { waiting.set(id, { ok, no, step }); worker!.postMessage({ id, img: img && typeof OffscreenCanvas === 'undefined' ? pixels(img) : img }) })
}
/** Starts the download early, so the first check is quicker. */
export const warmUp = () => { ask(null).catch(() => {}); demo().catch(() => {}) }

export async function fingerprint(img: ImageBitmap, step?: (s: Step) => void) { return { vector: (await ask(img, step))! } }

let data: Promise<{ meta: Meta; gallery: Float32Array }> | null = null
const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(`Could not load ${u}`); return r }
const demo = () => data ??= Promise.all([get(`/demo/pets.json?v=${VERSION}`).then(r => r.json() as Promise<Meta>), get(`/demo/gallery.bin?v=${VERSION}`).then(r => r.arrayBuffer())]).then(([meta, b]) => ({ meta, gallery: new Float32Array(b) })).catch(e => { data = null; throw e })
export const loadPets = () => demo().then(d => d.meta.pets)

/** More stored pets means more chance lookalikes, so the cut-off rises with the number of pets of that kind. */
export function cutoff(rows: Cut[], n: number) {
  const hi = rows.findIndex(c => c.pets >= n)
  if (hi < 1) return hi === 0 ? rows[0] : rows.at(-1)!
  const a = rows[hi - 1], b = rows[hi], t = Math.log(n / a.pets) / Math.log(b.pets / a.pets), mix = (k: 'strong' | 'min') => a[k] + t * (b[k] - a[k])
  return { strong: mix('strong'), min: mix('min') }
}

/** How alike a photo must be to be worth showing, when it is one of `n`. */
export const worthShowing = async (kind: Pet['kind'], n: number) => cutoff((await demo()).meta.cuts[kind], n).min
export const alike = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }

/** Compares with the demo pets, this person's own pets, and every pet reported missing by other people. */
export async function search(q: Float32Array, mine: Mine[]) {
  const shared = await api<Shared>('search', 'POST', { vector: [...q], model: VERSION }).catch(e => { console.warn('shared list not checked:', e.message); return null })
  const others = (shared?.near ?? []).filter(o => !mine.some(m => m.pet.id === o.pet.id)), kept = (k: Pet['kind']) => (shared?.count[k] ?? 0) - (shared ? mine.filter(m => m.pet.kind === k && m.pet.lost && !m.pet.id.startsWith('mine-')).length : 0)
  const { meta, gallery } = await demo(), best = new Map<string, Match>(), byId = new Map(meta.pets.map(p => [p.id, p])), own = [...meta.pets, ...mine.map(m => m.pet)], stored = (k: Pet['kind']) => own.filter(p => p.kind === k).length + kept(k)
  const cuts = { dog: cutoff(meta.cuts.dog, stored('dog')), cat: cutoff(meta.cuts.cat, stored('cat')) }
  const consider = (pet: Pet, photo: string, score: number) => { const old = best.get(pet.id); if (!old || score > old.score) best.set(pet.id, { pet, photo, score, level: 'possible' }) }
  const dot = (v: ArrayLike<number>, at = 0) => { let s = 0; for (let k = 0; k < q.length; k++) s += q[k] * v[at + k]; return s }
  meta.vectors.forEach((v, i) => consider(byId.get(v.pet)!, v.photo, dot(gallery, i * meta.dim)))
  mine.forEach(m => m.vectors.forEach((v, i) => consider(m.pet, m.pet.photos[i], dot(v))))
  others.forEach(o => consider(o.pet, o.photo, o.score))
  const ranked = [...best.values()].sort((a, b) => b.score - a.score), [top, next] = ranked
  // only one pet can be "the one", and only when it is well ahead of every other pet
  if (top && top.score >= cuts[top.pet.kind].strong && top.score - (next?.score ?? 0) >= meta.lead[top.pet.kind]) top.level = 'strong'
  return { matches: ranked.filter(m => m.score >= cuts[m.pet.kind].min).slice(0, 5), checked: stored('dog') + stored('cat'), alone: !shared }
}

/** Demo pets with the numbers of their photos, to show the find-me check without an upload. */
export const demoPets = async (names: string[]) => { const { meta, gallery } = await demo(); return names.map((n): Mine => { const pet = meta.pets.find(p => p.name === n)!; return { pet, vectors: meta.vectors.flatMap((v, i) => v.pet === pet.id ? [[...gallery.subarray(i * meta.dim, (i + 1) * meta.dim)]] : []) } }) }
