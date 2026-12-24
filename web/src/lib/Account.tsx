import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Icon } from './icons'
import { morph, Rise } from './motion'
import { hush, notify } from './notice'
import { sendCode, signIn, signOut, useStore } from './store'

const list = (n: string[]) => n.length < 2 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`

/** Sign in with a code sent by email. No password to remember. */
export function Account() {
  const { email: me, ready, mine } = useStore(), [email, setEmail] = useState(''), [code, setCode] = useState(''), [sent, setSent] = useState<'' | 'once' | 'again'>(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), form = useRef<HTMLFormElement>(null), working = useRef(false)
  const field = () => form.current?.querySelector('input'), to = email.trim()
  const go = async (f: () => Promise<unknown>) => { if (working.current) return; working.current = true; setBusy(true); setError(''); hush(); try { await f() } catch (e) { setError((e as Error).message); requestAnimationFrame(() => { field()?.focus(); field()?.select() }) } working.current = false; setBusy(false) }
  const ask = () => go(async () => { await sendCode(to); morph(() => { setSent(sent ? 'again' : 'once'); setCode('') }); setTimeout(() => field()?.focus(), 60) })
  const enter = (c: string) => go(async () => {
    const { moved, left, reason, photos, pets } = await signIn(to, c), lost = moved.filter(m => m.pet.lost).map(m => m.pet.name), names = list(moved.map(m => m.pet.name))
    scrollTo({ top: 0, behavior: 'instant' }); document.getElementById('main')?.focus({ preventScroll: true })
    if (left.length) notify('You’re signed in, but not every pet was saved', `${list(left)} could not be moved to your account. ${reason} Nothing is lost: sign out to see ${left.length > 1 ? 'them' : left[0]} in this browser.`, { bad: true })
    else notify('You’re signed in', lost.length ? `${names} ${moved.length > 1 ? 'are' : 'is'} saved in your account. Anyone who checks a photo can now find ${list(lost)}.` : moved.length ? `${names} ${moved.length > 1 ? 'are' : 'is'} now saved in your account.` : photos ? 'The photo you left can now be seen by an owner missing a pet like it.' : pets ? 'Your saved pets are here.' : 'Next, add a photo of your pet.')
  })
  const submit = (e: FormEvent) => { e.preventDefault(); if (sent) enter(code); else ask() }
  const type = (v: string) => { setCode(v); setError(''); const c = v.replace(/\D/g, ''); if (c.length === 6 && /^[\d\s]+$/.test(v)) enter(c) } // the last number signs you in

  useEffect(() => { // "Sign in" in the menu leads here
    const f = () => { if (!ready || !location.hash.includes('signin')) return; history.replaceState(null, '', '#/pets'); if (form.current) hush(); if (form.current) requestAnimationFrame(() => { form.current?.closest('section')?.scrollIntoView({ block: 'center' }); field()?.focus({ preventScroll: true }) }) }
    f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [ready])

  if (!ready) return null
  if (me) return <div className="signed"><span className="tick"><Icon name="check" size={16} /></span><p>Signed in as <b>{me}</b></p><button className="link" disabled={busy} onClick={() => go(async () => { await signOut(); setEmail(''); notify('You’re signed out', 'Pets in your account are still saved there.') })}>{busy ? 'Signing out…' : 'Sign out'}</button>{error && <p role="alert" className="error">{error}</p>}</div>
  return <Rise as="section" className="account card">
    <div className="words" id="account"><h2 className="small-title">{mine.some(m => m.pet.lost) ? 'Let finders anywhere see the report' : 'Use your pets on every device'}</h2>
      <p className="quiet">Without an account, pets stay in this browser. Sign in to save them, so anyone who checks a photo can find a missing one.</p></div>
    <form ref={form} className="form" onSubmit={submit}>
      {sent && <div className="sent-to" role="status"><span className="tick"><Icon name="check" size={18} /></span><p><b>{sent === 'again' ? 'New code sent' : 'Code sent'} to {to}</b><br /><span className="quiet">{sent === 'again' ? 'Use the newest email. Older codes no longer work.' : 'Look for “Your Sign-In Code - Pulang” from Neon Auth. It can take a minute, so check spam too.'}</span></p></div>}
      {!sent ? <label key="email">Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200} autoComplete="email" placeholder="you@example.com" aria-invalid={!!error || undefined} /></label>
        : <label key="code">6-digit code<input className="code" value={code} onChange={e => type(e.target.value)} readOnly={busy} required inputMode="numeric" autoComplete="one-time-code" pattern="\s*(\d\s*){6}" title="The 6 numbers in the email" maxLength={12} aria-invalid={!!error || undefined} /></label>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="acts"><button className="btn" disabled={busy}>{busy ? sent ? 'Checking…' : 'Sending…' : sent ? 'Sign in' : 'Email me a code'}</button>
        {sent && <><button type="button" className="link" disabled={busy} onClick={ask}>Send a new code</button><button type="button" className="link" disabled={busy} onClick={() => morph(() => { setSent(''); setError('') })}>Change email</button></>}</div>
      {!sent && <p className="quiet">New here? This also creates your account. No password, and we use your email only to sign you in.</p>}
    </form>
  </Rise>
}
