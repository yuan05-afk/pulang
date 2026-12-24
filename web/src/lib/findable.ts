import { useEffect, useState } from 'react'
import { alike, type Mine, type Pet } from './model'

/** Before a pet is lost: how easily would a stranger's photo find it? Each of its photos should look more like the pet's other
 *  photos than like any pet in a crowd it is compared with. The weakest photo decides. Tested in model/find_me_check.py. */
export type Level = 'hard' | 'fair' | 'easy'
type Rate = { pets: number; rate: number; low: number; high: number }
type Facts = { crowd: number; limits: [number, number]; levels: Record<Level, { first_five: Rate; first: Rate }>; photos_saved: Record<'1' | '2' | '3', Rate> }
export type FindMe = { level: Level | null; weakest: number; crowd: number; rate: number }

let data: Promise<{ facts: Record<Pet['kind'], Facts>; crowd: Int8Array }> | null = null
const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r }
const load = () => data ??= Promise.all([get('/demo/find-me.json').then(r => r.json()), get('/demo/crowd.bin').then(r => r.arrayBuffer())]).then(([facts, b]) => ({ facts, crowd: new Int8Array(b) })).catch(e => { data = null; throw e })

export async function findMe(kind: Pet['kind'], vectors: number[][]): Promise<FindMe> {
  const { facts, crowd } = await load(), f = facts[kind], dim = 192, from = kind === 'dog' ? 0 : facts.dog.crowd
  if (vectors.length < 2) return { level: null, weakest: 0, crowd: f.crowd, rate: f.photos_saved[1].rate }
  const gaps = vectors.map((v, i) => {
    let other = -1; for (let p = from; p < from + f.crowd; p++) other = Math.max(other, alike(v, crowd.subarray(p * dim, (p + 1) * dim)) / 256)
    return Math.max(...vectors.filter((_, j) => j !== i).map(w => alike(v, w))) - other
  }), worst = Math.min(...gaps), level = worst < f.limits[0] ? 'hard' : worst < f.limits[1] ? 'fair' : 'easy'
  return { level, weakest: gaps.indexOf(worst), crowd: f.crowd, rate: f.levels[level].first_five.rate }
}
export function useFindMe({ pet, vectors }: Mine, on = true) {
  const [is, setIs] = useState<FindMe | null>(null)
  useEffect(() => { let live = true; setIs(null); if (on) findMe(pet.kind, vectors).then(x => live && setIs(x)).catch(() => {}); return () => { live = false } }, [pet.id, vectors, on]) // eslint-disable-line
  return is
}
