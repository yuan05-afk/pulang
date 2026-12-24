import React from 'react'
import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import C from './cues.json'
import P from './places.json'
export const INK = '#000', GREY = '#555b60', PAGE = '#eef0f2', GREEN = '#c5e0a4', LINE = '#c9cdd1'
export const expo = Easing.out(Easing.exp), both = Easing.inOut(Easing.cubic), soft = Easing.bezier(.22, 1, .36, 1), back = Easing.out(Easing.back(1.4))
type Cue = { start: number; end: number; words: [string, number][] }
const cues = C as unknown as Record<string, Cue>
/** Second at which a scene's first word is spoken, plus an offset. */
export const at = (id: string, d = 0) => { if (!cues[id]) throw new Error('scene ' + id); return cues[id].start + d }
/** Second at which the n-th occurrence of a word is spoken. Stops the render when the word is missing. */
export const cue = (id: string, w: string, n = 1, d = 0) => { const h = cues[id].words.filter(x => x[0] === w)[n - 1]; if (!h) throw new Error(`cue ${id}/${w}#${n}`); return h[1] + d }
export const endOf = (id: string) => cues[id].end
export const useT = () => { const { fps } = useVideoConfig(); return useCurrentFrame() / fps }
export const go = (t: number, s: number, d = .5, e: (x: number) => number = expo) => interpolate(t, [s, s + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e })
export const between = (t: number, a: number, b: number, d = .3) => go(t, a, d, both) * (1 - go(t, b, d, both))
/** A thing that rests, moves, and rests again. Each move is [start, seconds, what changes, ease]. */
export const moves = <T extends Record<string, number>>(t: number, first: T, list: [number, number, Partial<T>, ((x: number) => number)?][]): T => { const s = { ...first }; for (const [a, d, to, e] of list) { const p = go(t, a, d, e ?? both); if (p > 0) for (const k in to) s[k] = (s[k] + ((to[k] as number) - s[k]) * p) as T[typeof k] } return s }
export type Rect = { x: number; y: number; w: number; h: number; r: number }
/** Site pages are shown at 1.2 times their size, with room for the four steps below. */
export const K = 1.2, OX = 96, OY = 6
export const place = (page: string, k: string, r = 22): Rect => { const q = (P as unknown as Record<string, Record<string, { x: number; y: number; w: number; h: number }>>)[page]?.[k]; if (!q) throw new Error(`place ${page}/${k}`); return { x: OX + q.x * K, y: OY + q.y * K, w: q.w * K, h: q.h * K, r: r * K } }
export type Look = Rect & { z: number; fx: number; fy: number; o: number; rot: number; cut: number; gone: number }
/** A photo with a camera inside: z is the zoom, fx and fy the point it looks at. cut wipes the room away. */
export const Photo = ({ src, cutSrc, iw, ih, s, beam }: { src: string; cutSrc?: string; iw: number; ih: number; s: Look; beam?: number }) => {
  if (s.o <= 0 || s.w <= 1) return null
  const k = Math.max(s.w / iw, s.h / ih) * s.z, W = iw * k, H = ih * k, clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v)), st: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: iw, height: ih, transformOrigin: '0 0', transform: `translate(${clamp(s.w / 2 - s.fx * W, s.w - W)}px,${clamp(s.h / 2 - s.fy * H, s.h - H)}px) scale(${k})`, maxWidth: 'none' }
  return <div style={{ position: 'absolute', left: 0, top: 0, width: s.w, height: s.h, transform: `translate(${s.x}px,${s.y}px) rotate(${s.rot}deg)`, borderRadius: s.r, overflow: 'hidden', opacity: s.o * (1 - s.gone) }}><Img src={staticFile(src)} style={st} />
    {cutSrc && s.cut > 0 && <div style={{ position: 'absolute', inset: 0, background: GREEN, clipPath: `inset(0 0 ${(1 - s.cut) * 100}% 0)` }}><Img src={staticFile(cutSrc)} style={st} /></div>}
    {!!beam && beam > 0 && beam < 1 && <div style={{ position: 'absolute', left: 0, right: 0, top: `${beam * 100}%`, height: 6, marginTop: -3, background: '#fff' }} />}</div> }
/** Words arrive one after another and then stay still. */
export const Line = ({ text, t, at: a, out = 999, size = 118, color = INK, gap = .06, style }: { text: string; t: number; at: number; out?: number; size?: number; color?: string; gap?: number; style?: React.CSSProperties }) => { if (t < a - .1 || t > out + .4) return null; const q = go(t, out, .3, Easing.in(Easing.cubic))
  return <div style={{ position: 'absolute', whiteSpace: 'nowrap', fontSize: size, lineHeight: 1.02, letterSpacing: '-.045em', fontWeight: 500, color, opacity: 1 - q, transform: `translateY(${-q * 26}px)`, ...style }}>{text.split(' ').map((w, i) => { const p = go(t, a + i * gap, .5, soft); return <span key={i} style={{ display: 'inline-block', marginRight: '.24em', opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * .42}em)` }}>{w}</span> })}</div> }
export const Pic = ({ name, style }: { name: string; style?: React.CSSProperties }) => <Img src={staticFile(name)} style={{ position: 'absolute', maxWidth: 'none', ...style }} />
/** One state of the live site. The menu bar holds still; the page under it slides in from the right and the old one leaves to the left. still: only fades, for a change on the same page. */
export const Page = ({ t, name, from, to, still, rise, leave }: { t: number; name: string; from: number; to: number; still?: boolean; rise?: boolean; leave?: boolean }) => { if (t < from - .02 || t > to + .6) return null
  const a = go(t, from, still ? .3 : .55, still ? both : soft), z = go(t, to, .35, both), W = 1440 * K, H = 900 * K, bar = 98 * K, o = Math.min(1, a * (still ? 1 : 1.5)) * (leave || !still ? 1 - z : 1 - go(t, to + .3, .1)), dx = still ? 0 : rise ? 0 : (1 - a) * 260, dy = rise ? (1 - a) * 180 : 0
  const part = (clip: string, x: number, y: number, op: number) => <Pic name={`${name}.png`} style={{ left: OX, top: OY, width: W, height: H, opacity: op, clipPath: clip, transform: `translate(${x}px,${y}px)` }} />
  return <>{part(`inset(${bar}px 0 0 0)`, dx - (leave ? z * 160 : 0), dy, o)}{part(`inset(0 0 ${H - bar}px 0)`, 0, 0, Math.min(1, go(t, from, .3)) * (leave ? 1 - z : 1 - go(t, to + .35, .1)))}</> }
/** A hand-drawn pointer that travels, presses and leaves. */
export const Cursor = ({ t, path, press }: { t: number; path: [number, number, number, number][]; press: number[] }) => { const first = path[0], last = path[path.length - 1]; if (t < first[0] - .05 || t > last[0] + last[1] + .5) return null
  let x = first[2], y = first[3]; for (const [a, d, tx, ty] of path.slice(1)) { const p = go(t, a, d, both); x += (tx - x) * p; y += (ty - y) * p - Math.sin(Math.PI * p) * 18 } const hit = Math.max(0, ...press.map(p => t > p - .08 && t < p + .16 ? 1 - Math.abs(t - p) / .16 : 0)), o = go(t, first[0], .2) * (1 - go(t, last[0] + last[1] + .2, .25))
  return <svg width="52" height="52" viewBox="0 0 24 24" style={{ position: 'absolute', left: x - 8, top: y - 5, opacity: o, transform: `scale(${1 - hit * .2})`, transformOrigin: '20% 10%' }}><path d="M4 2l15 11.5-6.6.9L9 21z" fill="#111" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg> }

export const MENU = 76
/** Two pictures of one page, the second one scrolled down by d. The page scrolls under a menu bar that holds still. */
export const Scroll = ({ t, a, b, d, from, at: when, secs = .9 }: { t: number; a: string; b: string; d: number; from: number; at: number; secs?: number }) => { if (t < from) return null
  const p = go(t, when, secs, both), y = -d * K * p, W = 1440 * K, H = 900 * K, bar = MENU * K
  return <><div style={{ position: 'absolute', left: OX, top: OY + bar, width: W, height: H - bar, overflow: 'hidden' }}><Pic name={`${a}.png`} style={{ left: 0, top: y - bar, width: W, height: H, clipPath: `inset(${bar}px 0 0 0)` }} /><Pic name={`${b}.png`} style={{ left: 0, top: y - bar + d * K, width: W, height: H, clipPath: `inset(${112 * K}px 0 0 0)`, opacity: p > 0 ? 1 : 0 }} /></div><Pic name={`${a}.png`} style={{ left: OX, top: OY, width: W, height: H, clipPath: `inset(0 0 ${H - bar}px 0)` }} /></> }
