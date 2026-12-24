import { useEffect, useRef, useState } from 'react'
import { FEE, rm } from './care'
import type { Mine, Pet } from './model'
import { calm, morph } from './motion'
import { notify } from './notice'
import { drawPoster } from './poster'
import { notMine, useStore } from './store'
import { look, useWatch } from './watch'

const day = (at: string) => new Date(at).toLocaleDateString('en-MY', { day: 'numeric', month: 'long' })

/** Found photos that look like a missing pet. Anyone can look. For members it happens by itself. */
export function Sightings({ mine: { pet } }: { mine: Mine }) {
  const { member, not } = useStore(), { list, count, at, busy, bad } = useWatch(), near = list.filter(s => s.pet === pet.id && !not.includes(`${pet.id} ${s.found.id}`)).slice(0, 3)
  return <div className="sightings">
    <p className="small-title">{near.length ? 'Someone may have found your pet' : member ? 'We are keeping watch' : 'Photos left by finders'}</p>
    {bad ? <p className="quiet">{bad}</p> : near.length === 0 && <p className="quiet">{at ? `${count === 1 ? 'One found photo was' : `${count} found photos were`} compared at ${new Date(at).toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' })}. None looks like ${pet.name} yet. ` : ''}{member ? 'New photos are compared every minute while this site is open.' : 'Look as often as you like. It is free.'}</p>}
    {near.length > 0 && <ul>{near.map(({ found }) => <li key={found.id}><img src={found.photo} alt="A found pet" /><div><p>{found.area || 'Area not given'}, {day(found.at)}</p>
      <div className="acts"><button className="link" onClick={() => notify(`The finder has been told about ${pet.name}`, 'Simulated: no real message was sent.')}>This is {pet.name}</button><button className="link" onClick={() => morph(() => notMine(pet.id, found.id))}>Not {pet.name}</button></div></div></li>)}</ul>}
    {!member && <div className="acts"><button className="btn small line" disabled={busy} onClick={() => look()}>{busy ? 'Looking…' : 'Look through found photos'}</button><a className="link" href="#/join">Let us look for you</a></div>}
  </div>
}

export function Poster({ pet }: { pet: Pet }) {
  const [open, setOpen] = useState(false), [phone, setPhone] = useState(''), [bad, setBad] = useState(false), canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (!open) return; const t = setTimeout(() => { drawPoster(canvas.current!, pet, phone.trim()).then(() => setBad(false), () => setBad(true)) }, 120); return () => clearTimeout(t) }, [open, phone, pet])
  const save = () => canvas.current!.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `missing-${pet.name.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000) }, 'image/png')
  if (!open) return <button className="link" onClick={() => setOpen(true)}>Make a poster</button>
  return <div className="poster"><canvas ref={canvas} role="img" aria-label={`Missing poster for ${pet.name}`} />
    <div><label>Phone number, if you want one<input type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} autoComplete="tel" /></label><p className="quiet">{pet.sample ? 'This is a preview. Posters of the sample pet can’t be saved, because we may not share its photo.' : 'Only drawn on the poster. We don’t keep it.'}</p>
      {bad && <p role="alert" className="quiet">The poster could not be drawn. Please try again.</p>}
      <div className="acts">{!pet.sample && <button className="btn small green-btn" onClick={save}>Save poster</button>}<button className="link" onClick={() => setOpen(false)}>Close</button></div></div></div>
}

const GIFTS = [10, 25, 50]
/** Offered when a pet comes home. */
export function Gift({ name, done }: { name: string; done: () => void }) {
  const [n, setN] = useState(GIFTS[1]), [given, setGiven] = useState(false), box = useRef<HTMLElement>(null)
  useEffect(() => { box.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'instant' : 'smooth' }) }, [])
  return <section ref={box} className="gift" aria-label="Thank-you gift">
    {given ? <><h2>Thank you, from you and {name}</h2><p>{rm(n)} given. After a {rm(FEE)} payment fee, <b>{rm(n - FEE)}</b> is left for rescue animals. Simulated: no money moved.</p><button className="link" onClick={() => morph(done)}>Done</button></>
      : <><h2>{name} is home. Help the next one?</h2><p>A one-time gift pays for the care of an animal still waiting for a home.</p>
        <fieldset><legend className="hide">Gift</legend>{GIFTS.map(g => <label key={g}><input type="radio" name="gift" checked={n === g} onChange={() => setN(g)} /><span>RM{g}</span></label>)}</fieldset>
        <div className="acts"><button className="btn" onClick={() => morph(() => setGiven(true))}>Give RM{n}</button><button className="link" onClick={() => morph(done)}>Not now</button></div><p className="quiet">Simulated payment. We won’t ask for card details.</p></>}
  </section>
}
