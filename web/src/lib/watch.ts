import { useEffect, useSyncExternalStore } from 'react'
import { alike, worthShowing } from './model'
import { notify } from './notice'
import { foundByOthers, foundHere, useStore, type Found } from './store'

/** Looks for missing pets among the photos finders have left. Anyone can press the button. For members it runs by itself while the site is open. */
export type Sighting = { pet: string; found: Found; score: number }
type State = { list: Sighting[]; count: number; at: number; busy: boolean; bad: string }
let now: State = { list: [], count: 0, at: 0, busy: false, bad: '' }, mine: ReturnType<typeof useStore>['mine'] = [], signedIn = false
const subs = new Set<() => void>(), set = (n: Partial<State>) => { now = { ...now, ...n }; subs.forEach(f => f()) }, EVERY = 60_000
export const useWatch = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => now)

export async function look(quiet = false) {
  if (now.busy) return; set({ busy: true, bad: '' })
  try {
    const lost = mine.filter(m => m.pet.lost), here = foundHere(), out = signedIn && lost.some(m => !m.pet.sample) ? await foundByOthers() : { count: 0, near: [] }, count = here.length + out.count, all: Sighting[] = []
    for (const { pet, vectors } of lost) {
      const least = await worthShowing(pet.kind, count)
      for (const f of here) all.push({ pet: pet.id, found: f, score: Math.max(...vectors.map(v => alike(v, f.v))) })
      for (const { pet: id, score, ...found } of out.near) if (id === pet.id) all.push({ pet: id, found, score })
      for (let i = all.length - 1; i >= 0; i--) if (all[i].pet === pet.id && all[i].score < least) all.splice(i, 1)
    }
    const old = new Set(now.list.map(s => s.pet + s.found.id)), fresh = all.filter(s => !old.has(s.pet + s.found.id))
    set({ list: all.sort((a, b) => b.score - a.score), count, at: Date.now(), busy: false })
    if (quiet && fresh.length) { const name = lost.find(m => m.pet.id === fresh[0].pet)!.pet.name; notify(`Someone may have found ${name}`, 'We compared a new found photo for you. Is it your pet?', { link: ['#/pets', 'See the photo'] }) }
  } catch (e) { set({ busy: false, bad: (e as Error).message }) }
}

/** Runs once for the whole site. */
export function useKeepWatch() {
  const { mine: pets, member, email, not } = useStore(); mine = pets; signedIn = !!email
  const lost = pets.filter(m => m.pet.lost).map(m => m.pet.id).join(), on = !!member && !!lost
  useEffect(() => { if (!on) return; look(true); const t = setInterval(() => { if (!document.hidden) look(true) }, EVERY); return () => clearInterval(t) }, [on, lost, email])
  useEffect(() => { if (not.length) set({ list: now.list.filter(s => !not.includes(`${s.pet} ${s.found.id}`)) }) }, [not])
}
