import { useRef, useState, type FormEvent } from 'react'
import { morph, Rise } from './motion'
import { sendCode, signIn, signOut, useStore } from './store'

/** Sign in with a code sent by email. No password to remember. */
export function Account() {
  const { email: me, ready, mine } = useStore(), [email, setEmail] = useState(''), [code, setCode] = useState(''), [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), input = useRef<HTMLInputElement>(null)
  const go = async (f: () => Promise<unknown>) => { if (busy) return; setBusy(true); setError(''); try { await f() } catch (e) { setError((e as Error).message) } setBusy(false) }
  const ask = () => go(async () => { await sendCode(email.trim()); morph(() => { setSent(true); setCode('') }); requestAnimationFrame(() => input.current?.focus()) })
  const submit = (e: FormEvent) => { e.preventDefault(); if (sent) go(async () => { await signIn(email.trim(), code); setSent(false); setCode('') }); else ask() }
  if (!ready) return null
  if (me) return <div className="signed"><p>Signed in as <b>{me}</b></p><button className="link" disabled={busy} onClick={() => go(async () => { await signOut(); setEmail('') })}>Sign out</button>{error && <p role="alert" className="error">{error}</p>}</div>
  return <Rise as="section" className="account card">
    <div className="words" id="account"><h2 className="small-title">{mine.some(m => m.pet.lost) ? 'Let finders anywhere see the report' : 'Use your pets on every device'}</h2>
      <p className="quiet">Without an account, pets stay in this browser. Sign in to save them, so anyone who checks a photo can find a missing one.</p></div>
    <form className="form" onSubmit={submit}>
      {!sent ? <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required maxLength={200} autoComplete="email" placeholder="you@example.com" /></label>
        : <label>Code sent to {email.trim()}<input ref={input} value={code} onChange={e => setCode(e.target.value)} required inputMode="numeric" autoComplete="one-time-code" pattern="\s*\d{6}\s*" title="The 6 numbers in the email" maxLength={10} /></label>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="acts"><button className="btn" disabled={busy}>{busy ? 'One moment…' : sent ? 'Sign in' : 'Email me a code'}</button>
        {sent && <><button type="button" className="link" disabled={busy} onClick={ask}>Send a new code</button><button type="button" className="link" onClick={() => morph(() => { setSent(false); setError('') })}>Change email</button></>}</div>
      <p className="quiet">{sent ? 'It can take a minute. Check your spam folder too.' : 'No password. We use your email only to sign you in.'}</p>
    </form>
  </Rise>
}
