import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Guide, startPet } from './lib/guide'
import { morph } from './lib/motion'
import { Notice } from './lib/notice'
import { openAccount, useStore } from './lib/store'
import { useKeepWatch } from './lib/watch'
import Home from './pages/Home'
import Check from './pages/Check'
import MyPets from './pages/MyPets'
import Join from './pages/Join'
import How from './pages/How'

const PAGES = { '': Home, check: Check, pets: MyPets, join: Join, how: How } as const
const LINKS = [['pets', 'My pets'], ['join', 'Membership'], ['how', 'How it works']] as const
type Route = keyof typeof PAGES
const route = (): Route => { const r = location.hash.replace(/^#\/?/, '').split('?')[0]; return r in PAGES ? r as Route : '' }

function Menu({ at }: { at: Route }) {
  const nav = useRef<HTMLElement>(null), [over, setOver] = useState<string | null>(null), show = over ?? (LINKS.some(l => l[0] === at) ? at : null)
  useLayoutEffect(() => {
    const n = nav.current!, el = show && n.querySelector<HTMLElement>(`[data-k="${show}"]`), move = () => { if (el) { n.style.setProperty('--x', `${el.offsetLeft}px`); n.style.setProperty('--w', `${el.offsetWidth}px`) } n.style.setProperty('--on', el ? '1' : '0') }
    move(); document.fonts.ready.then(move); addEventListener('resize', move); return () => removeEventListener('resize', move)
  }, [show])
  return <nav ref={nav} aria-label="Main" onPointerLeave={() => setOver(null)}><span className="nav-thumb" aria-hidden="true" />
    {LINKS.map(([k, t]) => <a key={k} data-k={k} href={`#/${k}`} aria-current={at === k ? 'page' : undefined} onPointerEnter={() => setOver(k)}>{t}</a>)}</nav>
}

/** Shows on every page whether you are signed in. */
function Me() {
  const { email, ready } = useStore()
  return email ? <a className="me in" href="#/pets" aria-label={`Your pets. Signed in as ${email}`} title={`Signed in as ${email}`}><span>{email[0].toUpperCase()}</span></a> : <a className="me" href="#/pets?signin" data-wait={!ready || undefined}>Sign in</a>
}

export default function App() {
  const [at, setAt] = useState(route), main = useRef<HTMLElement>(null), now = useRef(at)
  useEffect(() => {
    const f = () => { const r = route(); if (r === now.current) return; now.current = r; morph(() => { setAt(r); scrollTo({ top: 0, behavior: 'instant' }) }); main.current?.focus({ preventScroll: true }) }
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  const { mine } = useStore()
  useEffect(() => { const f = () => { if (location.hash === '#/pets?try') { history.replaceState(null, '', '#/pets'); startPet(mine) } }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [mine]) // a link that starts the guide
  useEffect(() => { openAccount() }, [])
  useKeepWatch()
  const Page = PAGES[at]
  return <>
    <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>Skip to content</a>
    <header className="bar">
      <a className="logo" href="#/"><img src="/mark.svg" alt="" width="36" height="36" /><span>Pulang</span></a>
      <Menu at={at} />
      <div className="bar-end"><Me /><a className="btn small" href="#/check" aria-current={at === 'check' ? 'page' : undefined}>Check a photo</a></div>
    </header>
    <Notice />
    <Guide at={at} />
    <main id="main" ref={main} tabIndex={-1}><Page key={at} /></main>
    <footer className="foot">
      <p className="foot-name">Pulang means “come home” in Malay.</p>
      <div>
        <p>A demo made for the PetFinder.my AI Fur Good hackathon. It is not run by PetFinder.my. Payments, messages to owners, sponsors and the 20 demo pets’ lost reports are simulated.</p>
        <p>Demo pets: PetFinder.my Adoption Prediction dataset, shown only to demonstrate this system. Names and stories are made up. Large pet photos: Alina Skazka on Pexels; The Lucky Neko, LUM3N and Manja Vitolic on Unsplash.</p>
      </div>
    </footer>
  </>
}
