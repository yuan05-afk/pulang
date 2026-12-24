import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { flushSync } from 'react-dom'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Content settles into place the first time it is scrolled into view. */
export function Rise({ children, delay = 0, className = '', as: Tag = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current!, io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.seen = ''; io.disconnect() } }, { rootMargin: '0px 0px -8% 0px' })
    io.observe(el); return () => io.disconnect()
  }, [])
  return <Tag ref={ref as never} className={`rise ${className}`} style={{ '--delay': `${delay}ms` } as CSSProperties}>{children}</Tag>
}

/** True once the element has been on screen. */
export function useSeen<T extends HTMLElement>(margin = '0px 0px -25% 0px') {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { rootMargin: margin })
    io.observe(ref.current); return () => io.disconnect()
  }, [margin])
  return [ref, seen] as const
}

/** Panels stick and the next one slides over. A panel taller than the screen sticks by its bottom edge, so nothing is cut off. */
export function Pile({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, fit = () => { for (const c of el.children) (c as HTMLElement).style.top = `${Math.min(12, innerHeight - (c as HTMLElement).offsetHeight - 12)}px` }
    const ro = new ResizeObserver(fit); for (const c of el.children) ro.observe(c)
    addEventListener('resize', fit); fit(); return () => { ro.disconnect(); removeEventListener('resize', fit) }
  })
  return <div className="pile" ref={ref}>{children}</div>
}

/** A pet that says something when you point at it or tap it. The words are only for fun, so screen readers skip them. */
export function Talk({ lines, children, className = '', hello, side = 'right' }: { lines: string[]; children: ReactNode; className?: string; hello?: number; side?: 'left' | 'right' }) {
  const [at, setAt] = useState(-1), [open, setOpen] = useState(false), timer = useRef(0), box = useRef<HTMLSpanElement>(null), key = lines.join('|')
  const say = (hold?: number) => { clearTimeout(timer.current); setAt(i => (i + 1) % lines.length); setOpen(true); if (hold) timer.current = window.setTimeout(() => setOpen(false), hold) }
  useEffect(() => { if (hello === undefined) return; const t = window.setTimeout(() => say(4200), hello); return () => { clearTimeout(t); clearTimeout(timer.current) } }, [key]) // eslint-disable-line
  useLayoutEffect(() => { // keep the words on the screen
    const b = box.current; if (!open || !b) return
    const left = b.parentElement!.getBoundingClientRect().left + b.offsetLeft, right = left + b.offsetWidth, w = document.documentElement.clientWidth, room = Math.max(14, b.offsetWidth * .17) // it springs a little wider than its size
    b.style.setProperty('--fix', `${left < room ? room - left : right > w - room ? w - room - right : 0}px`)
  }, [open, at])
  const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') say() }
  const tilt = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || calm()) return
    const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--tx', `${((e.clientX - r.left) / r.width - .5) * 2}`); e.currentTarget.style.setProperty('--ty', `${((e.clientY - r.top) / r.height - .5) * 2}`)
  }
  const leave = (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse') return // lifting a finger also counts as leaving
    setOpen(false); e.currentTarget.style.setProperty('--tx', '0'); e.currentTarget.style.setProperty('--ty', '0') }
  const line = lines[Math.max(0, at) % lines.length]
  return <div className={`talk ${className}`} data-open={open || undefined} data-side={side} onPointerEnter={enter} onPointerMove={tilt} onPointerLeave={leave} onPointerUp={e => { if (e.pointerType !== 'mouse') say(3600) }}>
    {children}
    <span ref={box} className="bubble" aria-hidden="true">{open && <span key={`${at}${line}`}>{line.split(' ').map((w, i) => <i key={i} style={{ '--i': i } as CSSProperties}>{w} </i>)}</span>}</span>
  </div>
}

/** Buttons that share one sliding highlight. */
export function Segments<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  const n = options.findIndex(o => o[0] === value)
  return <div className="seg" role="radiogroup" aria-label={label} style={{ '--n': options.length, '--at': n } as CSSProperties}><span className="seg-thumb" aria-hidden="true" />
    {options.map(([v, t], i) => <button key={v} type="button" role="radio" aria-checked={v === value} tabIndex={v === value ? 0 : -1} onClick={() => onChange(v)}
      onKeyDown={e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const j = (i + d + options.length) % options.length; onChange(options[j][0]); (e.currentTarget.parentElement!.querySelectorAll('button')[j]).focus() }}>{t}</button>)}</div>
}

/** Cross-fades between views; a photo with the same transition name travels from one view to the next. Wait for it before changing the view again. */
export async function morph(change: () => void) {
  const d = document as Document & { startViewTransition?: (f: () => void) => Record<'ready' | 'finished' | 'updateCallbackDone', Promise<void>> }
  if (!d.startViewTransition || calm() || document.hidden) { change(); return }
  const t = d.startViewTransition(() => flushSync(change)), skipped = () => {} // a newer change may cut this one short, which is fine
  t.ready.catch(skipped); t.finished.catch(skipped); await t.updateCallbackDone
}

/** Counts up to a number once it is on screen. */
export function Count({ to, on, suffix = '' }: { to: number; on: boolean; suffix?: string }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!on) return
    if (calm()) { setV(to); return }
    const t0 = performance.now(); let id = requestAnimationFrame(function f(t) { const k = Math.min(1, Math.max(0, (t - t0) / 900)); setV(to * (1 - (1 - k) ** 3)); if (k < 1) id = requestAnimationFrame(f) }); return () => cancelAnimationFrame(id)
  }, [to, on])
  return <>{Math.round(v)}{suffix}</>
}
