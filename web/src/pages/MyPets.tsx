import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { failed, formIs, samplePhotos, startPet, useGuide } from '../lib/guide'
import { useTour } from '../lib/hooks'
import { FindMeResult } from '../lib/FindMe'
import { Icon } from '../lib/icons'
import { Gift, Poster, Sightings } from '../lib/Lost'
import { about, fingerprint, useProgress, type Mine } from '../lib/model'
import { morph, Rise, Segments, Talk } from '../lib/motion'
import { notify } from '../lib/notice'
import { openPhoto, shrink } from '../lib/photo'
import { Account } from '../lib/Account'
import { addPet, removePet, setLost, useStore } from '../lib/store'
import { Photo } from '../lib/ui'

const SLOTS = [['side', 'Side view'], ['face', 'Face'], ['mark', 'Special mark']] as const
type Shot = { url: string; v: number[]; sample?: boolean }

export default function MyPets() {
  const { mine, email, ready, member } = useStore(), tour = useTour(), { on, looked } = useGuide(), guided = on === 'pet', form = useRef<HTMLFormElement>(null)
  const [adding, setAdding] = useState(false), [editing, setEditing] = useState<Mine | null>(null), [back, setBack] = useState(''), [shots, setShots] = useState<(Shot | null)[]>([null, null, null]), [busy, setBusy] = useState<number[]>([]), [over, setOver] = useState(false), [error, setError] = useState(''), [saving, setSaving] = useState(false), [doing, setDoing] = useState(''), loaded = useProgress()
  const [name, setName] = useState(''), [kind, setKind] = useState<'cat' | 'dog'>('cat'), [mark, setMark] = useState(''), [area, setArea] = useState('')
  const first = guided && !mine.some(m => m.pet.sample), open = adding || first || (ready && !mine.length), got = shots.filter(Boolean) as Shot[], who = name.trim(), ours = got.some(s => s.sample)

  useEffect(() => formIs(busy.length ? 'busy' : ours ? 'ready' : 'empty'), [busy, ours])

  async function add(files: FileList | File[], from = 0) {
    setError('')
    const free = [0, 1, 2].filter(i => !shots[i] && !busy.includes(i)).sort((a, b) => +(a < from) - +(b < from)), list = [...files]
    if (list.length > free.length) setError(free.length ? `Only ${free.length} more ${free.length === 1 ? 'photo fits' : 'photos fit'}, so we used the first.` : 'You already have three photos. Remove one to add another.')
    await Promise.all(list.slice(0, free.length).map(async (f, n) => {
      const i = free[n]; setBusy(b => [...b, i])
      try { const img = await openPhoto(f), { vector } = await fingerprint(img), shot = { url: shrink(img, 480), v: [...vector].map(x => +x.toFixed(5)) }; setShots(s => s.map((x, j) => j === i ? shot : x)) }
      catch (e) { setError(e instanceof Error && e.name === 'PhotoError' ? e.message : 'We could not check that photo. Please try again.') }
      setBusy(b => b.filter(x => x !== i))
    }))
  }
  /** Fills in the sample pet. Its photos go through the same check as any other photo. */
  async function fill() {
    if (!tour || busy.length) return
    if (!guided) startPet(mine)
    setError(''); failed(''); setShots([null, null, null]); setBusy([0, 1, 2]); setName(tour.name); setKind(tour.kind); setMark(tour.about); setArea(tour.area)
    try { setShots(await samplePhotos(tour.photos)) } catch (e) { const why = e instanceof Error && e.name === 'PhotoError' ? e.message : 'The sample photos did not load. Please try again.'; setError(why); failed(why) }
    setBusy([])
  }
  const clear = () => { setShots([null, null, null]); setName(''); setMark(''); setArea(''); setError(''); setAdding(false); setEditing(null) }
  const edit = (m: Mine) => morph(() => { setShots([0, 1, 2].map(i => m.vectors[i] ? { url: m.pet.photos[i], v: m.vectors[i] } : null)); setName(m.pet.name); setKind(m.pet.kind); setMark(m.pet.about); setArea(m.pet.area); setEditing(m); setAdding(true); scrollTo({ top: 0, behavior: 'instant' }) })
  async function save(e: FormEvent) {
    e.preventDefault(); if (saving) return
    if (!got.length) { setError('Add at least one photo of your pet.'); form.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return }
    const m = { pet: { id: `mine-${Date.now()}`, name: who, kind, about: mark.trim(), area: area.trim(), photos: got.map(p => p.url), lost: editing?.pet.lost ?? false, mine: true, ...ours && { sample: true } }, vectors: got.map(p => p.v) }
    setSaving(true); setError('')
    try { await addPet(m, editing?.pet.id); morph(() => { clear(); scrollTo({ top: 0, behavior: 'instant' }) }); if (editing) notify(`${who} is updated`, 'The new photos are used from now on.'); else if (ours) notify(`${who} is saved`, 'A sample pet. It stays in this browser, and only you can see it.'); else notify(`${who} is saved`, email ? 'If your pet ever goes missing, press Report missing.' : 'Saved in this browser. Sign in to keep it on every device.', email ? {} : { link: ['#/pets?signin', 'Sign in'] }) } catch (x) { setError((x as Error).message) }
    setSaving(false)
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) add(e.dataTransfer.files) }
  const change = async (id: string, f: () => Promise<void>, done: () => void) => { if (doing) return; setDoing(id); try { await f(); done() } catch (x) { notify('That did not work', (x as Error).message, { bad: true }) } setDoing('') }
  const report = (id: string, n: string, lost: boolean, sample?: boolean) => change(id, () => setLost(id, lost), () => !lost ? (setBack(n), notify(`Welcome home, ${n}!`, 'The missing report is closed.'))
    : sample ? notify(`${n} is reported missing`, `${n} is a sample pet, so only you can find it.`) : email ? notify(`${n} is reported missing`, `Anyone who checks a photo can now find ${n}.`) : notify(`${n} is reported missing`, `Only this browser can find ${n} so far. Sign in so everyone can.`, { link: ['#/pets?signin', 'Sign in'] }))
  const remove = (id: string, n: string, sample?: boolean) => { if (sample || confirm(email ? `Remove ${n} and all photos of ${n} from your account?` : `Remove ${n} from this browser?`)) change(id, () => removePet(id), () => { setBack(''); notify(`${n} was removed`, `The photos of ${n} are deleted too.`) }) }
  const cat = !got.length ? 'Start with a photo. Good side, please.' : !who ? 'Lovely. What’s the name?' : !area.trim() ? `${who}! Great name. Where do you live?` : `All set. ${who} looks after you, you look after ${who}.`

  return <section className="page pets">
    <div className="head row"><div><h1>My pets</h1><p className="lead">Add photos now, so a finder can recognise your pet later. {email ? 'They are saved in your account.' : 'They stay in this browser until you sign in.'}</p></div>
      {!open && <button className="btn" onClick={() => morph(() => setAdding(true))}><Icon name="plus" />Add another pet</button>}</div>

    {email && <Account />}
    {back && !adding && <Gift key={back} name={back} done={() => setBack('')} />}
    {mine.length > 0 && !adding && !first && <ul className="mine">{mine.map(m => { const { pet } = m; return <li key={pet.id} data-lost={pet.lost || undefined} style={{ viewTransitionName: `pet-${pet.id}` }}>
      <Talk lines={pet.lost ? ['I’m on my way home!', 'Don’t worry. I’ll be brave.'] : ['Best photo of me yet.', 'Who’s a good pet? Me.', 'Is that my human?']}><Photo eager src={pet.photos[0]} alt={pet.name} /></Talk>
      <div><p className="state">{pet.sample && 'Sample pet. '}{pet.lost ? 'Reported missing' : 'Photos ready'}</p><h2>{pet.lost ? `${pet.name} is missing` : pet.name}</h2>{about(pet) && <p>{about(pet)}</p>}
        <p className="quiet">{pet.sample ? 'This pet is only for trying things out. Other people can’t see it.' : pet.lost ? `${email ? `Anyone who checks a photo can now find ${pet.name}.` : `Only this browser can find ${pet.name} so far. Sign in below to tell everyone.`}` : 'If your pet ever goes missing, press Report missing.'}</p>
        {pet.lost ? <Sightings mine={m} /> : member || pet.sample ? <FindMeResult mine={m} show={guided && !looked && pet.sample} /> : <a className="teaser" href="#/join"><b>How easily would a stranger’s photo find {pet.name}?</b><span>Members get a check of their photos. See membership</span></a>}
        <div className="acts"><button className={pet.lost ? 'btn green-btn' : 'btn'} disabled={doing === pet.id} data-aim={(guided && looked && pet.sample && !pet.lost) || undefined} onClick={() => report(pet.id, pet.name, !pet.lost, pet.sample)}>{doing === pet.id ? 'One moment…' : pet.lost ? `${pet.name} is home` : 'Report missing'}</button><button className="link" disabled={!!doing} onClick={() => remove(pet.id, pet.name, pet.sample)}>Remove</button>{!pet.sample && <button className="link" onClick={() => edit(m)}>Change photos</button>}{pet.lost && <Poster pet={pet} />}</div></div>
    </li> })}</ul>}

    {open && <div className="maker">
      <form ref={form} className="card form" onSubmit={save}>
        <fieldset><legend>Photos</legend>
          <div className="slots" data-over={over || undefined} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }} onDrop={drop}>
            {SLOTS.map(([k, t], i) => shots[i] ? <button type="button" className="slot full" key={k} onClick={() => setShots(s => s.map((x, j) => j === i ? null : x))} aria-label={`Remove photo ${i + 1}`}><img src={shots[i]!.url} alt="" /><span><Icon name="close" size={18} /></span></button>
              : <label className="slot" key={k} data-busy={busy.includes(i) || undefined}><input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hide" aria-label={`Add photo: ${t}`} onChange={e => { const f = [...e.target.files ?? []]; e.target.value = ''; if (f.length) add(f, i) }} /><Icon name={k} size={34} /><b>{busy.includes(i) ? 'Checking…' : t}</b><i aria-hidden="true"><Icon name="plus" size={18} /></i></label>)}
          </div><p className="quiet">{busy.length > 0 && loaded < 1 ? <>Getting the photo checker ready, <span className="num">{Math.floor(loaded * 100)}%</span>. This happens only once.</> : 'Tap a box or drop photos here. One is enough, three work better.'}</p>
          {tour && !got.length && !busy.length && <button type="button" className="sample-pet" data-aim={first || undefined} onClick={fill}><img src={tour.photos[0]} alt="" /><span><b>No pet photos with you?</b>Use {tour.name}, our sample cat</span><Icon name="plus" size={18} /></button>}</fieldset>
        <div className="two"><label>Name<input value={name} onChange={e => setName(e.target.value)} required maxLength={30} autoComplete="off" /></label>
          <div className="field"><span>Kind</span><Segments label="Kind" value={kind} options={[['cat', 'Cat'], ['dog', 'Dog']]} onChange={setKind} /></div></div>
        <label>What makes it easy to spot?<input value={mark} onChange={e => setMark(e.target.value)} maxLength={80} placeholder="White tip on the tail" /></label>
        <label>Area<input value={area} onChange={e => setArea(e.target.value)} maxLength={40} placeholder="Petaling Jaya" /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="acts"><button className="btn" data-aim={(first && ours) || undefined} disabled={busy.length > 0 || saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Save pet'}</button>{mine.length > 0 && !first && <button type="button" className="link" onClick={() => morph(clear)}>Cancel</button>}</div>
      </form>
      <Rise delay={120} className="perch"><Talk key={cat} className="cutout cat" hello={500} lines={[cat]} side="left"><img src="/pets/cat.webp" alt="" width="900" height="797" /></Talk>
        <div className="tag" aria-hidden="true"><div className="tag-photo">{got[0] ? <img key={got[0].url} src={got[0].url} alt="" /> : <Icon name={kind === 'cat' ? 'face' : 'side'} size={64} />}</div>
          <h2 data-empty={!who || undefined}>{who || 'Your pet'}</h2><p>{[mark.trim(), area.trim()].filter(Boolean).join('. ') || 'This is what a finder will see.'}</p><div className="tag-dots">{[0, 1, 2].map(i => <i key={i} data-on={!!got[i] || undefined} />)}<span>{got.length} of 3 photos</span></div></div></Rise>
    </div>}
    {!email && <Account />}
  </section>
}
