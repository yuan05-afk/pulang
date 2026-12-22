import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Icon } from './icons'

/** One short message that says what just happened. It stays on screen when the page changes or scrolls. */
type Note = { id: number; title: string; text?: string; bad?: boolean; link?: [href: string, label: string] }
let now: Note | null = null, next = 0
const subs = new Set<() => void>(), tell = () => subs.forEach(f => f())
export function notify(title: string, text?: string, more: Pick<Note, 'bad' | 'link'> = {}) { now = { id: next++, title, text, ...more }; tell() }
const close = (id?: number) => { if (id === undefined || now?.id === id) { now = null; tell() } }

/** Takes the message away, so it never covers a form someone is filling in. */
export const hush = () => close()

export function Notice() {
  const note = useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => now), timer = useRef(0)
  const start = () => { clearTimeout(timer.current); if (note && !note.bad) timer.current = window.setTimeout(() => close(note.id), 7000) }
  useEffect(() => { start(); return () => clearTimeout(timer.current) }, [note]) // eslint-disable-line
  return <div className="toasts" role="status">{note && <div key={note.id} className="toast" data-bad={note.bad || undefined} role={note.bad ? 'alert' : undefined} onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={start} onFocus={() => clearTimeout(timer.current)} onBlur={start}>
    {!note.bad && <span className="tick"><Icon name="check" size={18} /></span>}
    <div><p><b>{note.title}</b></p>{note.text && <p className="quiet">{note.text}</p>}{note.link && <a className="link" href={note.link[0]} onClick={() => close()}>{note.link[1]}</a>}</div>
    <button className="x" onClick={() => close()} aria-label="Close message"><Icon name="close" size={18} /></button></div>}</div>
}
