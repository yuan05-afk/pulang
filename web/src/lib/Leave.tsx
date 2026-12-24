import { useState } from 'react'
import { PER_PHOTO, SPONSOR } from './care'
import { Icon } from './icons'
import { MOST_A_DAY } from './rules'
import { leavePhoto, takeBack, useStore, type Verdict } from './store'

/** A finder leaves the photo, so an owner who reports the pet later still comes across it. */
export function Leave({ photo, vector, sample }: { photo: string; vector: Float32Array; sample: boolean }) {
  const { email } = useStore(), [area, setArea] = useState(''), [is, setIs] = useState<Verdict | 'busy' | null>(null), [bad, setBad] = useState('')
  const shared = !!email && !sample
  const go = async (e: React.FormEvent) => { e.preventDefault(); if (is) return; setBad(''); setIs('busy'); try { setIs(await leavePhoto(photo, vector, area.trim(), sample)) } catch (x) { setBad((x as Error).message); setIs(null) } }
  const back = async () => { if (!is || is === 'busy' || !is.id) return; try { await takeBack(is.id); setIs(null) } catch (x) { setBad((x as Error).message) } }
  if (is && is !== 'busy') return <div className="leave" role="status" data-done>
    <h2 className="small-title"><span className="tick"><Icon name="check" size={18} /></span>{is.why === 'repeat' ? 'We already have this photo' : 'The photo is waiting for its owner'}</h2>
    <p>{is.why === 'repeat' ? 'Someone left the same picture before, so it is not added twice.' : `If someone reports a pet like this in the next 30 days, they will see it. ${shared ? '' : sample ? 'This is a sample, so it stays in this browser.' : 'For now it is only in this browser.'}`}</p>
    <p className="counted" data-yes={is.why === 'counted' || undefined}><b>{is.why === 'counted' ? `RM${PER_PHOTO} for rescue animals` : 'RM0 for rescue animals'}</b>{is.why === 'counted' ? `${SPONSOR}, a made-up clinic, pays this for each real found photo. Simulated.` : is.why === 'repeat' ? 'Sponsors don’t pay for repeats. This keeps out bots and fakes.' : `Sponsors pay for ${MOST_A_DAY} photos a day from one person. This keeps out bots and fakes.`}</p>
    {bad && <p role="alert" className="error">{bad}</p>}
    {is.id && <div className="acts">{!shared && !sample && <a className="btn small" href="#/pets?signin">Sign in so owners can see it</a>}<button className="link" onClick={back}>Take the photo back</button></div>}
  </div>
  return <form className="leave" onSubmit={go}><h2 className="small-title">Leave the photo for its owner</h2>
    <p>The owner may not know yet that their pet is gone. Only people missing a similar pet can see the photo, and it is deleted after 30 days.</p>
    <label>Where did you see it?<input value={area} onChange={e => setArea(e.target.value)} maxLength={40} placeholder="Petaling Jaya" /></label>
    {bad && <p role="alert" className="error">{bad}</p>}
    <button className="btn" disabled={is === 'busy'}>{is === 'busy' ? 'One moment…' : 'Leave the photo'}</button></form>
}
