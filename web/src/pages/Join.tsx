import { useRef, useState, type CSSProperties } from 'react'
import { CARE, FEE, LEFT, PER_PHOTO, PRICE, rm, SPONSOR } from '../lib/care'
import { FindMeResult } from '../lib/FindMe'
import { useExamples } from '../lib/hooks'
import { Icon } from '../lib/icons'
import { calm, morph, Rise, Segments, Talk } from '../lib/motion'
import { notify } from '../lib/notice'
import { MOST_A_DAY } from '../lib/rules'
import { setMember, useStore } from '../lib/store'


export default function Join() {
  const { member } = useStore(), [care, setCare] = useState<string>(CARE[0].name), [busy, setBusy] = useState(false), [owners, setOwners] = useState(120), title = useRef<HTMLHeadingElement>(null)
  const chosen = member?.rescue ?? care, buys = CARE.find(c => c.name === chosen)
  const pay = () => { if (busy) return; setBusy(true); setTimeout(() => { morph(() => { setMember({ rescue: care, since: new Date().toISOString() }); setBusy(false); scrollTo({ top: 0, behavior: 'instant' }) }); title.current?.focus({ preventScroll: true }) }, calm() ? 0 : 900) }
  const Receipt = <div className="receipt" data-paid={!!member || undefined} data-busy={busy || undefined}>
    <div className="paper"><p className="paper-top">{member ? 'Receipt' : 'Your receipt will look like this'}</p>
      <dl><div><dt>Membership</dt><dd>{rm(PRICE)}</dd></div><div><dt>Payment fee</dt><dd>−{rm(FEE)}</dd></div><div className="total"><dt>Left for care</dt><dd>{rm(LEFT)}</dd></div></dl>
      <p className="paper-for">For <b key={chosen}>{chosen}</b></p>{buys && <p className="paper-buys">{Math.ceil(buys.cost / LEFT)} members like you {buys.act}.</p>}<p className="quiet">{member ? `Started ${new Date(member.since).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })}. ` : ''}Simulated. Before PetFinder.my’s share for running the service.</p></div></div>

  return <><section className="page split top join">
    <div className="words">
      <h1 ref={title} tabIndex={-1}>{member ? 'You’re a member. Thank you.' : 'We keep watch. Rescues get fed.'}</h1>
      <p className="lead">{member ? 'Your pets now have the find-me check, and we keep watch for any that go missing. This was a simulated payment. No money moved.' : 'For RM10 a month we check that your pet can be found, and look for it if it ever goes missing. RM9 of it is left for rescue animals.'}</p>
      {member ? <div className="acts"><a className="btn" href="#/pets">Go to My pets</a><button className="link" onClick={() => { morph(() => setMember(null)); notify('Membership cancelled', 'Your pets can still be found.') }}>Cancel membership</button></div>
        : <><fieldset className="cares"><legend>What should your money support?</legend>{CARE.map(({ name: full }) => <label key={full}><input type="radio" name="care" checked={care === full} onChange={() => setCare(full)} /><span>{full}</span><i aria-hidden="true"><Icon name="check" size={16} /></i></label>)}</fieldset>
          <div className="acts"><button className="btn" onClick={pay} aria-busy={busy}>{busy ? 'Starting…' : 'Start membership'}</button><p className="quiet">Simulated payment. We won’t ask for card details.</p></div></>}
    </div>
    <div className="till"><Talk key={member ? 'in' : 'out'} className="cutout kitten" hello={member ? 700 : 1500} lines={member ? ['Thank you! That’s dinner sorted.', 'You’re my favourite human.'] : ['Is that for my dinner?', 'I’d pay in purrs, but they said no.', 'Pick one. They’re all good.']} side="left"><img src="/pets/kitten.webp" alt="" width="800" height="1076" /></Talk>{Receipt}</div>
  </section>

  <Perks />
  <section className="panel green"><div className="inner split">
    <Rise className="words"><h2>What RM9 grows into</h2><p className="lead">Move the slider to see what a group of owners could pay for each month.</p>
      <p className="quiet">Prices: neutering and vaccines as listed by <a href="https://www.spca.org.my/what-we-do/spay-neuter/">SPCA Selangor</a>, food as reported by <a href="https://cj.my/142172/save-the-strays-team-saving-strays-one-tail-at-a-time/">Save The Strays Team</a> in 2024. They are not partners of this demo.</p></Rise>
    <Rise delay={100} className="adds"><p className="big"><output htmlFor="owners">RM{(owners * LEFT).toLocaleString('en')}</output><span>a month left for care</span></p>
      <label htmlFor="owners"><b>{owners}</b> {owners === 1 ? 'member' : 'members'}</label><input id="owners" type="range" min="1" max="500" value={owners} style={{ '--v': (owners - 1) / 499 } as CSSProperties} onChange={e => setOwners(+e.target.value)} />
      <ul className="buys" aria-live="polite">{CARE.map(c => { const n = Math.floor(owners * LEFT / c.cost); return <li key={c.name}><b>{n}</b>{n === 1 ? c.one : c.many}</li> })}</ul>
      <p className="quiet">Each line is what the whole sum could pay for. RM10 each, less a RM1 payment fee we assumed. An example, not a forecast.</p></Rise></div></section>
  <section className="panel soft"><div className="inner"><Rise className="head"><h2>Fair to everyone</h2></Rise>
    <div className="notes">{[['Finding is free', 'Checking a photo, reporting a pet missing, looking through found photos and making a poster cost nothing, for everyone.'], ['Stop any time', 'Leave and your pets stay saved. A missing one can still be found.'], ['No fake finds', `${SPONSOR}, a made-up sponsor, pays RM${PER_PHOTO} for each real found photo. Repeats don’t count, and one person counts ${MOST_A_DAY} times a day at most.`]].map(([h, p], i) => <Rise key={h} delay={i * 80}><h3>{h}</h3><p>{p}</p></Rise>)}</div></div></section></>
}

/** The find-me check on pets from our demo, with its real results. */
function Perks() {
  const pets = useExamples(), [at, setAt] = useState('Kelabu'), one = pets.find(m => m.pet.name === at)
  return <section className="panel"><div className="inner split perks">
    <Rise className="words"><h2>What members get</h2>
      <dl><div><dt>Find-me check</dt><dd>Before anything happens, see how easily a stranger’s photo would find your pet, and which photo to change.</dd></div>
        <div><dt>We keep watch</dt><dd>If your pet goes missing, every found photo is compared with it for you. You hear about it when one looks right. In this demo it runs while the site is open, and no emails are sent.</dd></div></dl></Rise>
    <Rise delay={100} className="card perk"><Segments label="Demo pet" value={at} options={[['Kelabu', 'Kelabu'], ['Rimau', 'Rimau'], ['Hitam', 'Hitam']]} onChange={setAt} />
      {one && <><div className="perk-photos">{one.pet.photos.map((p, i) => <img key={p} src={p} alt={`Photo ${i + 1} of ${one.pet.name}, a demo pet`} />)}</div><FindMeResult key={at} mine={one} photos /></>}</Rise>
  </div></section>
}
