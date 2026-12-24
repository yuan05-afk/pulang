import { useEffect, useState } from 'react'
import { demoPets, loadPets, type Mine, type Pet } from './model'

const cache = new Map<string, Promise<unknown>>()
const once = <T,>(k: string, f: () => Promise<T>) => { if (!cache.has(k)) cache.set(k, f().catch(e => { cache.delete(k); throw e })); return cache.get(k) as Promise<T> }
function useOnce<T>(k: string, f: () => Promise<T>, start: T) {
  const [v, setV] = useState(start)
  useEffect(() => { let on = true; once(k, f).then(x => on && setV(x)).catch(() => {}); return () => { on = false } }, [k]) // eslint-disable-line
  return v
}
const json = (u: string) => () => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json() })

export type Sample = { photo: string; label: string; says: string[]; miss?: boolean; answer: string | null }
export type Tour = { name: string; kind: Pet['kind']; about: string; area: string; photos: string[]; found: string }
export type Story = { photo: string; cut: string; name: string; bars: number[]; list: { name: string; photo: string; score: number }[] }
export type Row = { kind: 'Cats' | 'Dogs'; pets: number; steps: { label: string; top5: number; low: number; high: number }[] }
export type Results = { rows: Row[]; note: string }
export const usePets = () => useOnce<Pet[]>('pets', loadPets, [])
export const useExamples = () => useOnce<Mine[]>('examples', () => demoPets(['Hitam', 'Rimau', 'Kelabu']), [])
export const useSamples = () => useOnce<Sample[]>('samples', json('/demo/samples.json'), [])
export const useTour = () => useOnce<Tour | null>('tour', json('/demo/tour.json'), null)
export const useStory = () => useOnce<Story | null>('story', json('/demo/story.json'), null)
export const useResults = () => useOnce<Results | null>('results', json('/demo/results.json'), null)
