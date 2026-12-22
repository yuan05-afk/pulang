import { useRef, useState, type CSSProperties } from 'react'
import { Icon } from '../lib/icons'
import { calm, morph, Rise, Talk } from '../lib/motion'
import { notify } from '../lib/notice'
import { setMember, useStore } from '../lib/store'

const CARE = [['Food for shelter animals', 'Food'], ['Vet care for injured strays', 'Vet care'], ['Vaccines for kittens and puppies', 'Vaccines']] as const
const rm = (n: number) => `RM${n.toLocaleString('en', { minimumFractionDigits: 2 })}`

export default function Join() {
  const { member } = useStore(), [care, setCare] = useState<string>(CARE[0][0]), [busy, setBusy] = useState(false), [owners, setOwners] = useState(120), title = useRef<HTMLHeadingElement>(null)
  const chosen = member?.rescue ?? care
  const pay = () => { if (busy) return; setBusy(true); setTimeout(() => { morph(() => { setMember({ rescue: care, since: new Date().toISOString() }); setBusy(false); scrollTo({ top: 0, behavior: 'instant' }) }); title.current?.focus({ preventScroll: true }) }, calm() ? 0 : 900) }
  const Receipt = <div className="receipt" data-paid={!!member || undefined} data-busy={busy || undefined}>
    <div className="paper"><p className="paper-top">{member ? 'Receipt' : 'Your receipt will look like this'}</p>
      <dl><div><dt>Membership</dt><dd>{rm(10)}</dd></div><div><dt>Payment fee</dt><dd>−{rm(1)}</dd></div><div className="total"><dt>Left for care</dt><dd>{rm(9)}</dd></div></dl>
      <p className="paper-for">For <b key={chosen}>{chosen}</b></p><p className="quiet">{member ? `Started ${new Date(member.since).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}. ` : ''}Simulated. Before PetFinder.my’s share for running the service.</p></div></div>

  return <><section className="page split top join">
    <div className="words">
      <h1 ref={title} tabIndex={-1}>{member ? 'You’re a member. Thank you.' : 'RM10 a month. Two good things.'}</h1>
      <p className="lead">{member ? 'This was a simulated payment. No money moved.' : 'Your pet’s photos are ready if it ever goes missing, and your fee helps care for a rescue animal.'}</p>
      {member ? <div className="acts"><a className="btn" href="#/pets">Add your pet</a><button className="link" onClick={() => { morph(() => setMember(null)); notify('Membership cancelled', 'Your pets can still be found.') }}>Cancel membership</button></div>
        : <><fieldset className="cares"><legend>What should your money support?</legend>{CARE.map(([full]) => <label key={full}><input type="radio" name="care" checked={care === full} onChange={() => setCare(full)} /><span>{full}</span><i aria-hidden="true"><Icon name="check" size={16} /></i></label>)}</fieldset>
          <div className="acts"><button className="btn" onClick={pay} aria-busy={busy}>{busy ? 'Starting…' : 'Start membership'}</button><p className="quiet">Simulated payment. We won’t ask for card details.</p></div></>}
    </div>
    <div className="till"><Talk key={member ? 'in' : 'out'} className="cutout kitten" hello={member ? 700 : 1500} lines={member ? ['Thank you! That’s dinner sorted.', 'You’re my favourite human.'] : ['Is that for my dinner?', 'I’d pay in purrs, but they said no.', 'Pick one. They’re all good.']} side="left"><img src="/pets/kitten.webp" alt="" width="800" height="1076" /></Talk>{Receipt}</div>
  </section>

  <section className="panel"><div className="inner split">
    <Rise className="words"><h2>Small, but it adds up</h2><p className="lead">Move the slider to see what a group of owners could give each month.</p></Rise>
    <Rise delay={100} className="adds"><p className="big"><output htmlFor="owners">RM{(owners * 9).toLocaleString('en')}</output><span>a month left for care</span></p>
      <label htmlFor="owners"><b>{owners}</b> {owners === 1 ? 'member' : 'members'}</label><input id="owners" type="range" min="1" max="500" value={owners} style={{ '--v': (owners - 1) / 499 } as CSSProperties} onChange={e => setOwners(+e.target.value)} />
      <p className="quiet">RM10 each, less a RM1 payment fee we assumed. An example, not a forecast.</p></Rise></div></section>
  <section className="panel soft"><div className="inner"><Rise className="head"><h2>Fair to everyone</h2></Rise>
    <div className="notes">{[['Always free', 'Anyone can check a photo or report a missing pet. No membership needed.'], ['Stop any time', 'If you leave, your pet can still be found.'], ['You choose', 'Pick what your money supports, and see it on every receipt.']].map(([h, p], i) => <Rise key={h} delay={i * 80}><h3>{h}</h3><p>{p}</p></Rise>)}</div></div></section></>
}
