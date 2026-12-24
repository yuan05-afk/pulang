import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { failed, ownPhoto, showing, stopGuide, taken, trySample, useGuide } from '../lib/guide'
import { Leave } from '../lib/Leave'
import { usePets, useSamples, type Sample } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { about, fingerprint, search, useProgress, warmUp, type Match, type Step } from '../lib/model'
import { morph, Rise, Talk } from '../lib/motion'
import { openPhoto, shrink } from '../lib/photo'
import { useStore } from '../lib/store'
import { Closeness, Photo } from '../lib/ui'

type View = { step: 'start' } | { step: 'busy'; photo: string; now: Step } | { step: 'done'; photo: string; matches: Match[]; checked: number; alone: boolean; ours: boolean; vector: Float32Array; small: string } | { step: 'sent'; photo: string; match: Match }
const STEPS: [Step, string][] = [['load', 'Getting ready'], ['find', 'Finding the animal'], ['read', 'Looking at its markings'], ['compare', 'Comparing with missing pets']]
const TRIALS: [string, string, number[]][] = [['Missing pets', 'Someone reported them. The check should name each one.', [0, 1, 2, 3]], ['Unknown pet', 'Nobody reported this one. It should say so.', [4]], ['A hard photo', 'One the check gets wrong.', [5]]]
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

export default function Check() {
  const { mine } = useStore(), pets = usePets(), samples = useSamples(), input = useRef<HTMLInputElement>(null), title = useRef<HTMLHeadingElement>(null), run = useRef(0), asked = useRef(false), loaded = useProgress(), guide = useGuide()
  const [view, setView] = useState<View>({ step: 'start' }), [error, setError] = useState(''), [over, setOver] = useState(false)
  useEffect(() => { warmUp() }, [])
  useEffect(() => { if (view.step === 'done' || view.step === 'sent') title.current?.focus() }, [view.step])

  const check = useCallback(async (file: File, ours?: { sample?: Sample }) => {
    const id = ++run.current, live = () => id === run.current; setError(''); if (!ours) ownPhoto()
    try {
      const img = await openPhoto(file), photo = shrink(img), t0 = performance.now(); if (!live()) return
      await morph(() => { showing('busy'); setView({ step: 'busy', photo, now: 'load' }); scrollTo({ top: 0, behavior: 'instant' }) }); if (!live()) return
      const { vector } = await fingerprint(img, now => { if (live()) setView(v => v.step === 'busy' ? { ...v, now } : v) })
      const found = await search(vector, mine); if (!live()) return
      setView(v => v.step === 'busy' ? { ...v, now: 'compare' } : v)
      await wait(Math.max(0, 1100 - (performance.now() - t0))); if (!live()) return // long enough to see the scan once
      morph(() => { showing('done', found.matches, ours?.sample); setView({ step: 'done', photo, ...found, ours: !!ours, vector, small: shrink(img, 480) }); scrollTo({ top: 0, behavior: 'instant' }) })
    } catch (e) {
      if (!live()) return
      const why = e instanceof Error && e.name === 'PhotoError' ? e.message : 'The photo check could not start. Check your connection and try again.'
      showing('start'); if (ours?.sample) stopGuide(); else failed(why); setView({ step: 'start' }); setError(why)
    }
  }, [mine])
  const { want } = guide
  useEffect(() => { // one of our photos, chosen here, on another page or in the guide
    if (!want) return
    taken(); fetch(want.photo).then(r => { if (!r.ok) throw new Error(); return r.blob() }).then(b => check(new File([b], 'sample.jpg', { type: 'image/jpeg' }), { sample: want.sample })).catch(() => { showing('start'); stopGuide(); setError('The sample photo did not load. Please try again.') })
  }, [want, check])
  useEffect(() => { const n = +(location.hash.match(/sample=(\d+)/)?.[1] ?? NaN); if (samples[n] && !asked.current) { asked.current = true; trySample(samples[n], n) } }, [samples])
  useEffect(() => { showing('start') }, [])
  const again = () => { run.current++; setError(''); morph(() => { ownPhoto(); showing('start'); setView({ step: 'start' }); scrollTo({ top: 0, behavior: 'instant' }) }) }

  if (view.step === 'sent') return <Sent {...view} title={title} again={again} />

  if (view.step === 'done') {
    const { matches } = view, [top, ...rest] = matches, strong = top?.level === 'strong'
    const tell = (match: Match) => morph(() => { ownPhoto(); showing('sent'); setView({ step: 'sent', photo: view.photo, match }); scrollTo({ top: 0, behavior: 'instant' }) })
    return <section className="page results">
      <div className="head"><h1 ref={title} tabIndex={-1}>{!top ? 'No good match yet' : strong ? 'This could be the one' : matches.length === 1 ? 'One pet looks similar' : 'A few pets look similar'}</h1>
        <p className="lead">{top ? 'Compare the markings yourself. Only the owner can say for sure.' : `We checked ${view.checked} pets and none looks close enough. This pet may not be registered yet.`}</p>
        {view.alone && <p role="status" className="quiet">We could not reach the shared list just now, so pets reported by other people were not checked. Please try again in a moment.</p>}</div>
      <div className={top ? 'versus' : 'versus alone'}>
        <figure><Photo eager name="query" src={view.photo} alt="The photo you checked" /><figcaption>{view.ours ? 'Sample photo' : 'Your photo'}</figcaption></figure>
        {top ? <figure><Talk lines={[`Is that me? I think that’s me.`, `Tell my human I’m okay!`, `${top.pet.name}. Nice to meet you.`]} side="left"><Photo eager src={top.photo} alt={`${top.pet.name}, ${top.pet.about}`} /></Talk><figcaption>{top.pet.name}</figcaption></figure>
          : <div className="nomatch"><h2 className="small-title">What you can do now</h2><ul className="ticks"><li><Icon name="check" size={18} />Try a clearer photo, taken from the side</li><li><Icon name="check" size={18} />Ask a vet to scan for a microchip</li></ul>
            <div className="acts"><button className="btn line" onClick={again}>Use another photo</button><a className="link" href="#/pets">Is it your pet? Add it</a></div></div>}
        {top && <div className="versus-info"><Closeness strong={strong} /><h2>{top.pet.name}</h2><p>{about(top.pet)}</p>
          <div className="acts"><button className={strong ? 'btn' : 'btn line'} data-aim={(guide.on === 'pet' && top.pet.sample) || undefined} onClick={() => tell(top)}>Tell {top.pet.name}’s owner</button><button className="link" onClick={again}>Use another photo</button></div></div>}
      </div>
      {rest.length > 0 && <><h2 className="also">Also similar</h2><ol className="others">{rest.map((m, i) => <Rise as="li" key={m.pet.id} delay={i * 70}><Photo src={m.photo} alt={`${m.pet.name}, ${m.pet.about}`} />
        <div><h3>{m.pet.name}</h3><p>{about(m.pet)}</p><Closeness strong={m.level === 'strong'} /><button className="link" onClick={() => tell(m)}>Tell {m.pet.name}’s owner</button></div></Rise>)}</ol></>}
      {top ? <details className="none"><summary>None of these is the pet</summary><Leave photo={view.small} vector={view.vector} sample={view.ours} /></details> : <Leave photo={view.small} vector={view.vector} sample={view.ours} />}
    </section>
  }

  if (view.step === 'busy') { const at = STEPS.findIndex(s => s[0] === view.now); return <section className="page scanning" aria-busy="true">
    <div className="scan"><Photo eager name="query" src={view.photo} alt="" /><span className="beam" aria-hidden="true" /></div>
    <div role="status"><h1>Looking closely</h1><ol className="steps">{STEPS.map(([k, t], i) => <li key={k} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}><span aria-hidden="true">{i < at && <Icon name="check" size={16} />}</span>{k === 'compare' ? `Comparing with ${pets.length + mine.length} pets` : t}{k === 'load' && i === at && loaded < 1 && <span className="num" aria-hidden="true">{Math.floor(loaded * 100)}%</span>}</li>)}</ol>
      {at === 0 && loaded < 1 && <><div className="load" aria-hidden="true"><i style={{ transform: `scaleX(${loaded})` }} /></div><p className="quiet">The first check downloads the photo checker, about 29 MB. After that it takes a second or two.</p></>}</div>
  </section> }

  return <section className="page check">
    <div className="split top">
      <div className="words"><h1>Check a photo</h1><p className="lead">Use a clear photo of the whole pet. The photo stays on your device, unless you choose to leave it for its owner.</p>
        <ul className="ticks"><li><Icon name="check" size={18} />A side view shows the most markings</li><li><Icon name="check" size={18} />Daylight is better than flash</li><li><Icon name="check" size={18} />One pet in the photo</li></ul></div>
      <div className={over ? 'drop over' : 'drop'} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }}
        onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) check(f) }}>
        <input ref={input} id="photo" type="file" accept="image/jpeg,image/png,image/webp" className="hide" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) check(f) }} />
        <label className="btn" htmlFor="photo"><Icon name="camera" />Take or choose a photo</label><p>{over ? 'Let go to check it' : 'or drop one here'}</p>
        {samples.length > 0 && <button className="btn line" onClick={() => trySample(samples[0], 0)}>No photo? Use ours</button>}
        {error && <p role="alert" className="error">{error}</p>}
        <Talk className="cutout peek" hello={1600} lines={['Got a photo for me?', 'I’m very good at faces.', 'Drop it right on my nose.']}><img src="/pets/peek.webp" alt="" width="1500" height="622" /></Talk>
      </div>
    </div>
    {samples.length > 0 && <div className="samples"><h2>Test it with our photos</h2><p className="lead">We know who each pet is, so you can see when the check is right and when it is wrong.</p>
      <ol className="trials">{TRIALS.map(([h, p, ids]) => <li key={h} style={{ '--n': ids.length } as CSSProperties}><h3>{h}</h3><p>{p}</p>
        <div>{ids.map(i => <Talk key={i} lines={samples[i].says.length ? samples[i].says : ['I moved. Sorry.']}><button onClick={() => trySample(samples[i], i)}><Photo src={samples[i].photo} alt="" /><span>{samples[i].label}</span>{i in guide.tried && <b data-right={guide.tried[i] || undefined}><Icon name={guide.tried[i] ? 'check' : 'close'} size={14} />{guide.tried[i] ? 'It was right' : 'It was wrong'}</b>}</button></Talk>)}</div></li>)}</ol></div>}
  </section>
}

function Sent({ match, photo, title, again }: { match: Match; photo: string; title: React.RefObject<HTMLHeadingElement | null>; again: () => void }) {
  const { name } = match.pet, [n, setN] = useState(1)
  useEffect(() => { const a = setTimeout(() => setN(2), 1200), b = setTimeout(() => setN(3), 2900); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  return <section className="page split top sent">
    <div className="words"><h1 ref={title} tabIndex={-1}>Thank you. {name}’s owner has been told.</h1>
      <p className="lead">You talk here, so nobody’s phone number is shown.</p>
      <h2 className="small-title">While you wait</h2>
      <ul className="ticks"><li><Icon name="check" size={18} />Keep the pet somewhere quiet, with water</li><li><Icon name="check" size={18} />Meet in a public place, such as a vet clinic</li><li><Icon name="check" size={18} />Ask for another photo before you hand it over</li><li><Icon name="check" size={18} />Never pay anyone who asks for money first</li></ul>
      <div className="acts"><button className="btn" onClick={again}>Check another photo</button><a className="link" href="#/join">Help a rescue</a></div></div>
    <div className="thread" aria-live="polite"><p className="thread-top">{name}’s owner <span>Simulated: no real message was sent</span></p>
      <div className="msg me"><Photo eager name="query" src={photo} alt="The photo you sent" /><p>Hi, I think I found {name}.</p></div>
      {n === 2 && <div className="msg typing" aria-label="Typing"><i /><i /><i /></div>}
      {n === 3 && <div className="msg"><p>That looks just like {name}! Where are you? I can come now.</p></div>}</div>
  </section>
}
