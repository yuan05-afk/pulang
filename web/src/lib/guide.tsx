import { useEffect, useSyncExternalStore } from 'react'
import { useSamples, useTour, type Sample } from './hooks'
import { Icon } from './icons'
import { fingerprint, warmUp, type Match, type Mine } from './model'
import { calm } from './motion'
import { hush, notify } from './notice'
import { openPhoto, shrink } from './photo'
import { removePet, useStore } from './store'

/** Two guides for people without a pet at hand. "tests" checks our sample photos one by one. "pet" follows a sample pet from its owner to its finder.
    Both use the real pages and the real photo check. The guide only says what to press next, or presses it for you. */
type Want = { photo: string; sample?: Sample }
type State = { on: 'tests' | 'pet' | null; test: number; view: 'start' | 'busy' | 'done' | 'sent'; top: string | null; right: boolean; told: boolean; looked: boolean; form: 'empty' | 'busy' | 'ready'; why: string; want: Want | null; tried: Record<number, boolean> }
const KEY = 'pulang-guide', idle: State = { on: null, test: 0, view: 'start', top: null, right: false, told: false, looked: false, form: 'empty', why: '', want: null, tried: {} }
let now: State = { ...idle, on: sessionStorage.getItem(KEY) ? 'pet' : null, looked: sessionStorage.getItem(KEY) === 'looked' }
const subs = new Set<() => void>()
function set(next: Partial<State>) { now = { ...now, ...next }; if (now.on === 'pet') sessionStorage.setItem(KEY, now.looked ? 'looked' : '1'); else sessionStorage.removeItem(KEY); subs.forEach(f => f()) }
export const useGuide = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => now)

const isSample = (m: Mine) => !!m.pet.sample
const go = (hash: string) => { if (location.hash !== hash) location.hash = hash }
/** Asks the check page to look at one of our photos. */
export function tryPhoto(photo: string) { hush(); set({ want: { photo } }); go('#/check') }
export function trySample(sample: Sample, test: number) { hush(); set({ want: { photo: sample.photo, sample }, on: 'tests', test, view: 'busy' }); if (!location.hash.startsWith('#/check')) go('#/check') }
export const taken = () => set({ want: null })
export const formIs = (form: State['form']) => { if (now.form !== form) set({ form }) }
/** Something went wrong on the page. The guide says so too, because it may cover the message. */
export const failed = (why: string) => set({ why })
export function startPet(mine: Mine[]) { const old = mine.find(isSample); if (old) removePet(old.pet.id); warmUp(); set({ ...idle, on: 'pet', tried: now.tried }); go('#/pets') }
export const stopGuide = () => set({ on: null, view: now.view })

/** The check page says what is on screen. For our own photos we know the right answer, so we can say if the check was right. */
export const showing = (view: State['view'], matches: Match[] = [], sample?: Sample) => {
  const top = matches[0]?.pet.name ?? null, right = !!sample && top === sample.answer
  set({ view, top, right, why: '', told: now.told || view === 'sent', ...view === 'done' && sample && now.on === 'tests' ? { tried: { ...now.tried, [now.test]: right } } : {} })
}
/** Someone chose their own photo, so the sample tests are over. */
export const ownPhoto = () => { if (now.on === 'tests') set({ on: null }) }

export async function samplePhotos(photos: string[]) {
  return Promise.all(photos.map(async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const img = await openPhoto(new File([await r.blob()], 'sample.jpg', { type: 'image/jpeg' })), { vector } = await fingerprint(img); return { url: shrink(img, 480), v: [...vector].map(x => +x.toFixed(5)), sample: true } }))
}

type Say = { step: number; of: number; title: string; text: string; photo?: string; act?: [label: string, run: () => void]; tone?: 'right' | 'wrong' }
/** Presses the marked button on the page, after showing where it is. */
function press() {
  const el = document.querySelector<HTMLElement>('[data-aim]'); if (!el) return
  el.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' }); setTimeout(() => el.click(), calm() ? 0 : 650)
}

export function Guide({ at }: { at: string }) {
  const g = useGuide(), { mine } = useStore(), samples = useSamples(), tour = useTour(), pet = mine.find(isSample)
  useEffect(() => { if (g.on === 'tests' && at !== 'check' && !g.want) stopGuide() }, [at, g.on, g.want])
  const say = g.on === 'tests' ? tests(g, samples, () => startPet(mine)) : g.on === 'pet' && tour ? journey() : null
  useEffect(() => { document.documentElement.toggleAttribute('data-guide', !!say) }, [say])
  if (!say) return null

  function journey(): Say {
    const n = tour!.name, of = 7, back = (page: string, label: string): Say['act'] => at === page ? undefined : [label, () => go(`#/${page}`)]
    if (g.told) return at === 'join'
      ? { step: 7, of, title: 'This is what pays for rescue care', text: 'Owners pay RM10 a month for the find-me check and for us to keep watch. RM9 of it is left for care. Nothing is charged here.', act: ['Finish', finish] }
      : { step: 6, of, title: `${n} is going home`, text: 'Checking and reporting are free. Next, see how owners like this one help rescue animals.', act: ['See membership', () => go('#/join')] }
    if (!pet) return { step: 1, of, title: `Pretend ${n} is your cat`, photo: tour!.photos[0], ...at === 'pets' && g.form === 'empty' && g.why ? { text: g.why, tone: 'wrong' as const, act: ['Try again', press] as Say['act'] } : at !== 'pets' || g.form === 'empty' ? { text: 'Owners add photos before anything goes wrong. We have some of ' + n + ' for you.', act: back('pets', 'Go to My pets') ?? ['Use the photos', press] as Say['act'] }
      : g.form === 'busy' ? { text: 'The photo check is reading the three photos. The first time takes a little longer.' } : { text: 'The photos are ready. Save the pet, and it can be found if it ever goes missing.', act: ['Save pet', press] as Say['act'] } }
    if (!pet.pet.lost && !g.looked) return { step: 2, of, title: `Would a stranger’s photo find ${n}?`, text: 'We compare the photos with other cats before anything goes wrong. Members get this for every pet.', photo: pet.pet.photos[0], act: back('pets', 'Go to My pets') ?? [`Next: ${n} gets out`, () => set({ looked: true })] }
    if (!pet.pet.lost) return { step: 3, of, title: `Oh no, ${n} got out`, text: 'Press Report missing, so people who find a cat can look for a match.', photo: pet.pet.photos[0], act: back('pets', 'Go to My pets') ?? ['Report missing', press] }
    if (at === 'check' && g.view === 'busy') return { step: 4, of, title: 'Checking a new photo', text: `A different photo, in a different place. The check does not know it is ${n}.` }
    if (at === 'check' && g.view === 'done') return g.top === n
      ? { step: 5, of, title: `It found ${n}`, text: 'Compare the two photos, then tell the owner. The message is simulated.', tone: 'right', act: [`Tell ${n}’s owner`, press] }
      : { step: 5, of, title: `It did not put ${n} first`, text: 'That can happen. Try the stranger’s photo again.', tone: 'wrong', act: ['Try again', () => tryPhoto(tour!.found)] }
    if (at === 'check' && g.why) return { step: 4, of, title: 'That photo was not checked', text: g.why, tone: 'wrong', act: ['Try again', () => tryPhoto(tour!.found)] }
    return { step: 4, of, title: 'Now you are a stranger', text: 'You see a ginger cat on some stairs and take this photo. Who is it?', photo: tour!.found, act: ['Check this photo', () => tryPhoto(tour!.found)] }
  }
  async function finish() { set({ ...idle, tried: now.tried }); if (pet) await removePet(pet.pet.id); notify('That is the whole journey', `${tour!.name} was a sample and is removed. Now try it with a pet you know.`, { link: ['#/check', 'Check a photo'] }) }

  return <aside className="guide" aria-label="Guide">
    {say.photo && <img src={say.photo} alt="" />}
    <div className="guide-say" role="status"><p className="guide-at">{say.tone && <span className="guide-tone" data-tone={say.tone}><Icon name={say.tone === 'right' ? 'check' : 'close'} size={14} /></span>}{`Step ${say.step} of ${say.of}`}</p><p className="guide-title">{say.title}</p><p className="guide-text">{say.text}</p></div>
    {say.act && <button className="btn green-btn" onClick={say.act[1]}>{say.act[0]}</button>}
    <button className="x" onClick={stopGuide} aria-label="Close the guide"><Icon name="close" size={18} /></button>
    <i className="guide-bar" aria-hidden="true"><i style={{ transform: `scaleX(${say.step / say.of})` }} /></i>
  </aside>
}

/** Sample 0 to 3 are pets someone reported, 4 is a pet nobody reported, 5 is a photo the check gets wrong. */
const PARTS = [[0, 1, 2, 3], [4], [5]]
function tests(g: State, samples: Sample[], owner: () => void): Say | null {
  const s = samples[g.test]; if (!s) return null
  const step = PARTS.findIndex(p => p.includes(g.test)) + 1, of = 3, tone = g.right ? 'right' as const : 'wrong' as const
  const next: Say['act'] = step === 1 ? ['Next: an unknown pet', () => trySample(samples[4], 4)] : step === 2 ? ['Next: a hard photo', () => trySample(samples[5], 5)] : ['Now try the owner’s side', owner]
  if (g.view !== 'done') return { step, of, title: ['A pet someone is looking for', 'A pet nobody reported', 'A photo that is hard'][step - 1], text: ['The check has not seen this photo before. Can it name the pet?', 'The right answer is that there is no match.', 'We picked this one because the check struggles with it.'][step - 1] }
  if (g.right) return { step, of, tone, act: next, title: s.answer ? `Right. This is ${s.answer}.` : 'Right. There is no match.', text: s.answer ? 'The room is hidden before comparing, so only the animal counts.' : 'Nobody reported this puppy, so the check says so instead of guessing.' }
  return { step, of, tone, act: next, title: s.answer ? `Wrong. This is ${s.answer}.` : 'Wrong. Nobody reported this puppy.', text: s.miss ? 'We show this on purpose. It is why only the owner can confirm a match.' : g.top ? `The check put ${g.top} first. It can be wrong, so only the owner can confirm.` : 'The check found nothing close enough. A clearer photo may help.' }
}
