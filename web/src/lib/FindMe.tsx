import { useEffect, useRef } from 'react'
import { useFindMe } from './findable'
import type { Mine } from './model'
import { calm } from './motion'

const SAYS = { easy: 'Easy to find', fair: 'Could be easier to find', hard: 'Hard to find' } as const, BARS = { hard: 1, fair: 2, easy: 3 } as const
/** The result of the find-me check: a level, what it meant in our test, and which photo to change. */
export function FindMeResult({ mine, photos, show }: { mine: Mine; photos?: boolean; show?: boolean }) {
  const is = useFindMe(mine), { pet } = mine, kind = `${pet.kind}s`, box = useRef<HTMLDivElement>(null)
  useEffect(() => { if (!is || !show) return; const t = setTimeout(() => box.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' }), 500); return () => clearTimeout(t) }, [is, show]) // the guide points at it
  if (!is) return <div className="findme" aria-busy="true"><p className="findme-top">Comparing the photos…</p></div>
  const { level, weakest, crowd, rate } = is, of100 = Math.round(rate * 100)
  return <div ref={box} className="findme" data-level={level ?? 'one'}>
    <p className="findme-top">{level && <span aria-hidden="true">{[1, 2, 3].map(i => <i key={i} data-on={i <= BARS[level] || undefined} />)}</span>}{level ? SAYS[level] : 'One photo is not enough to tell'}</p>
    <p className="quiet">{level ? `We compared the photos with ${crowd} other ${kind}. In our test, ${of100} of 100 ${kind} at this level came up in a finder’s first five results.` : `With one photo, ${of100} of 100 ${kind} came up in a finder’s first five results. Three photos did better.`}</p>
    {level && level !== 'easy' && <div className="weak">{!photos && <img src={pet.photos[weakest]} alt={`Photo ${weakest + 1} of ${pet.name}`} />}<p><b>{photos ? `Photo ${weakest + 1} is the weakest.` : 'This photo is the weakest.'}</b> It looks most like other {kind}. A clear side view in daylight could help.</p></div>}
  </div>
}
