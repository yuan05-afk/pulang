import React from 'react'
import { AbsoluteFill, Audio, Composition, Easing, continueRender, delayRender, registerRoot, staticFile } from 'remotion'
import { at, back, between, both, cue, Cursor, endOf, expo, go, GREEN, GREY, INK, K, Line, LINE, Look, moves, OX, OY, Page, PAGE, Photo, Pic, place, Rect, soft, useT } from './kit'
import length from './length.json'
import demo from './demo.json'
import real from './real.json'
const font = delayRender('font'); new FontFace('HG', `url(${staticFile('font.woff2')})`, { weight: '300 800' }).load().then(f => { document.fonts.add(f); continueRender(font) })
const DEEP = '#2c5418', FULL: Rect = { x: 0, y: 0, w: 1920, h: 1080, r: 0 }, sq = (x: number, y: number, w: number, r = 44): Rect => ({ x, y, w, h: w, r }), mid: React.CSSProperties = { left: 0, width: 1920, textAlign: 'center' }
type M = Parameters<typeof moves<Look>>[2]

/* When each scene takes over */
const T = { pulang: at('pulang', -.2), ready: at('ready', -.55), missing: at('missing', -.1), found: at('found', -.45), check: cue('found', 'just', 1, -.3), how: at('how', -.4), match: at('match', -.5), home: at('home', -.35), out: endOf('home') + .1, none: at('none', -.5), proof: at('proof', -.45), limits: at('limits', -.45), money: at('money', -.45), cast: at('forecast', -.45), end: at('end', -.6) }
const SUN = [1280,1859]
const ROW = (i: number) => 150 + i * 132

/* The finder's photo */
const phone: Rect = { x: 1190, y: 96, w: 424, h: 850, r: 50 }
const finder: M = [
  [T.found - .3, .02, { ...phone, y: 1150, z: 1.02 }], [T.found - .25, .01, { o: 1 }], [T.found, .65, { y: phone.y }, soft],
  [cue('found', 'photo', 1, -.55), .62, { ...place('check', 'drop', 40), z: 1 }], [T.how, .62, { ...sq(150, 130, 780, 56), z: 1, fy: .36 }], [cue('how', 'disappears', 1, -.1), .9, { cut: 1 }],
  [T.match, .7, { ...place('match', 'you', 24), cut: 0 }], [T.home, .8, place('sent', 'photo', 16)], [T.out + .3, .3, { o: 0 }],
  [T.cast - .2, .02, { ...phone, x: 1260, y: 1150, fy: .36 }], [T.cast - .15, .01, { o: 1 }], [T.cast + .1, .65, { y: phone.y }, soft], [cue('forecast', 'we', 1, -.35), .5, { y: 1200 }]]
/* The owner's photo */
const owner: M = [
  [cue('ready', 'an', 1, -.3), .02, sq(1500, 1120, 420, 48)], [cue('ready', 'an', 1, -.27), .01, { o: 1 }], [cue('ready', 'an', 1, -.25), .5, { y: 560, x: 1330 }, soft], [cue('ready', 'photo', 1, 0), .7, place('pets-form', 'slot', 24)],
  [cue('ready', "that's", 1, -.15), .75, place('in-ready', 'photo', 24)], 
  [T.found - .05, .45, { o: 0, x: 60 }], [cue('how', 'closest', 1, -.4), .02, { ...sq(1030, ROW(5) + 12, 92, 20), fy: .34, z: 1.7 }], [cue('how', 'closest', 1, -.1), .3, { o: 1 }], [cue('how', 'rises', 1, -.1), .9, { y: ROW(0) + 12 }],
  [T.match, .7, { ...place('match', 'him', 24), z: 1, fy: .5 }], [T.home, .5, { o: 0, y: 300 }],
  [T.out - .3, .02, { ...sq(960, 1090, 400, 60), z: 1.05 }], [T.out - .2, .01, { o: 1 }], [T.out - .1, .7, { ...FULL, fx: .3, fy: .36, z: 1.25 }], [T.out + .6, T.none - T.out, { z: 1.34 }, x => x], [T.none, .62, { y: -1100 }]]
const F0: Look = { ...phone, y: 1150, z: 1.02, fx: .57, fy: .36, o: 0, rot: 0, cut: 0, gone: 0 }, H0: Look = { ...sq(150, 520, 400, 44), z: 1.12, fx: .495, fy: .45, o: 0, rot: 0, cut: 0, gone: 0 }
/* The camera over the site */
const cam = (t: number) => moves(t, { s: 1, x: 960, y: 540 }, [
  [T.ready + .75, 1.9, { s: 1.12, x: 860, y: 560 }], [cue('ready', 'photo', 1, 0), .8, { s: 1.32, x: 690, y: 560 }], [cue('ready', "that's", 1, -.15), .9, { s: 1.1, x: 960, y: 640 }], [cue('missing', 'one', 1, -.3), .8, { s: 1.22, x: 905, y: 690 }], [T.found - .1, .5, { s: 1, x: 960, y: 540 }],
  [cue('match', 'these', 1, -.2), 1.2, { s: 1.12, x: 900, y: 600 }], [T.home, .8, { s: 1.45, x: 1356, y: 540 }], [T.out - .1, .8, { s: 1, x: 960, y: 540 }], [cue('none', 'says', 1, -.3), 1, { s: 1.18, x: 800, y: 470 }], [T.proof, .5, { s: 1, x: 960, y: 540 }],
  [cue('money', 'keep', 1, -.2), .8, { s: 1.12, x: 860, y: 560 }], [cue('money', "what's", 1, -.2), 1, { s: 1.28, x: 1358, y: 566 }], [cue('money', "what's", 1, .8), 4.5, { s: 1.36, y: 572 }, x => x], [T.cast, .5, { s: 1, x: 960, y: 540 }]])

/* The dog and kitten from the site's header, in the same place and with the same colours */
const Art = ({ t, a, z = 999 }: { t: number; a: number; z?: number }) => { if (t < a - .05 || t > z + .6) return null; const m = go(t, a, .6, soft), d = go(t, a + .12, .6, back), k = go(t, a + .4, .55, back), q = go(t, z, .45, Easing.in(Easing.cubic)), nod = Math.sin((t - a) * 1.5) * .8
  return <div style={{ position: 'absolute', left: 1016, top: 317, width: 736, height: 544, opacity: Math.min(1, m * 1.6) * (1 - q), transform: `translate(${q * 200}px,${(1 - m) * 60}px)` }}><div style={{ position: 'absolute', inset: 0, borderRadius: 48, background: `radial-gradient(120% 62% at 26% 112%, #b0d18a 99%, transparent 100%), ${GREEN}` }} />
    <div style={{ position: 'absolute', left: 0, right: -40, top: -160, bottom: 0, overflow: 'hidden', borderRadius: '0 0 48px 48px' }}><Pic name="dog.webp" style={{ left: 8, bottom: 0, width: 522, transformOrigin: '50% 100%', transform: `translateY(${(1 - d) * 640}px) rotate(${nod}deg)` }} /><Pic name="kitten.webp" style={{ left: 398, bottom: 0, width: 301, transformOrigin: '50% 100%', transform: `translateY(${(1 - k) * 440}px) rotate(${-nod * .7}deg)` }} /></div></div> }
const Frame = ({ t }: { t: number }) => { const a = cue('photo', 'one', 1, -.25), p = go(t, a, .4, soft), s = between(t, cue('photo', 'photo', 1, .02), cue('photo', 'photo', 1, .14), .09), o = p * (1 - go(t, T.pulang - .1, .25)); if (o <= 0) return null
  const g = (1 - p) * 70 - s * 18, x = 1040 - g, y = 196 - g, w = 470 + g * 2, h = 470 + g * 2, L = 64
  return <svg width="1920" height="1080" style={{ position: 'absolute', inset: 0, opacity: o }}><path d={`M${x} ${y + L}V${y}h${L} M${x + w - L} ${y}h${L}v${L} M${x + w} ${y + h - L}v${L}h${-L} M${x + L} ${y + h}H${x}v${-L}`} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /></svg> }

const Steps = ({ t }: { t: number }) => { const names = ['Ready', 'Missing', 'Found', 'Home'], on = [T.ready + .3, cue('missing', 'missing', 1, -.2), T.found + .2, cue('home', 'yes', 1, -.1)], show = go(t, T.ready + .1, .5) * (1 - go(t, T.out - .1, .3)); if (show <= 0) return null
  return <div style={{ position: 'absolute', left: 0, right: 0, bottom: 26, display: 'flex', justifyContent: 'center', gap: 18, opacity: show }}><div style={{ display: 'flex', gap: 8, background: '#fff', borderRadius: 22, padding: 8, boxShadow: '0 10px 34px rgba(20,28,36,.13)' }}>{names.map((n, i) => { const p = go(t, on[i], .4), next = on[i + 1] === undefined ? 0 : go(t, on[i + 1], .4), a = p * (1 - next)
    return <div key={n} style={{ position: 'relative', padding: '10px 30px', fontSize: 32, fontWeight: 500, letterSpacing: '-.02em', color: a > .5 ? '#fff' : p > .5 ? INK : '#6b7177' }}><div style={{ position: 'absolute', inset: 0, background: INK, borderRadius: 16, opacity: a }} /><span style={{ position: 'relative' }}>{n}</span></div> })}</div></div> }

const lerp = (a: number, b: number, p: number) => a + (b - a) * p, hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a: string, b: string, p: number) => `rgb(${hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], p))).join(',')})`
const N = real.numbers as number[], hi = Math.max(...N.map(Math.abs))
const Numbers = ({ t }: { t: number }) => { const a = cue('how', 'markings', 1, -.1), z = cue('how', 'closest', 1, -.5); if (t < a || t > z + .7) return null
  return <><Line text="192 numbers" t={t} at={cue('how', 'numbers', 1, -.1)} out={z} size={64} style={{ left: 1030, top: 830 }} />{N.map((v, i) => { const c = i % 16, r = Math.floor(i / 16), d = ((i * 37) % 192) / 192, p = go(t, a + d * .4, .65, both), e = go(t, z + c * .012, .4, both), x = lerp(330 + c * 26, 1030 + c * 47, p), y = lerp(330 + r * 34, 210 + r * 47, p) - Math.sin(Math.PI * p) * 60
    return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 41, height: 41, borderRadius: 10, background: mix('#dfe4dd', DEEP, Math.abs(v) / hi), opacity: Math.min(1, p * 5) * (1 - e), transform: `scale(${lerp(.4, 1, p) * (1 - e * .5)})` }} /> })}</> }
const LIST = (real.rank as [string, number, string][]).slice(0, 6), FROM = [5, 2, 0, 4, 1, 3]
const Rank = ({ t }: { t: number }) => { const a = cue('how', 'closest', 1, -.1), b = cue('how', 'rises', 1, -.1); if (t < a - .1 || t > T.match + .5) return null; const o = 1 - go(t, T.match - .1, .28)
  return <>{LIST.map((row, j) => { const i = LIST.length - 1 - j, [n, s, f] = LIST[i], p = go(t, a + FROM[i] * .05, .4, soft), m = go(t, b, .9, both), y = lerp(ROW(FROM[i]), ROW(i), m), top = i === 0
    return <div key={n} style={{ position: 'absolute', left: 1010, top: y, width: 760, height: 116, borderRadius: 30, background: top ? mix('#ffffff', GREEN, m) : '#fff', opacity: p * o, transform: `translateX(${(1 - p) * 80}px)` }}>{!top && <div style={{ position: 'absolute', left: 20, top: 12, width: 92, height: 92, borderRadius: 20, overflow: 'hidden' }}><Pic name={f.slice(1)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></div>}
      <div style={{ position: 'absolute', left: 144, top: 32, fontSize: 44, fontWeight: 500, letterSpacing: '-.03em' }}>{n}</div><div style={{ position: 'absolute', right: 36, top: 32, fontSize: 44, fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>{s.toFixed(2)}</div></div> })}</> }

const Chip = ({ t, a, z, x, y, text }: { t: number; a: number; z: number; x: number; y: number; text: string }) => { const p = go(t, a, .45, soft) * (1 - go(t, z, .2)); return p <= 0 ? null : <div style={{ position: 'absolute', left: x, top: y + (1 - p) * 20, opacity: p, background: '#fff', borderRadius: 16, padding: '8px 20px', fontSize: 32, fontWeight: 500, letterSpacing: '-.02em' }}>{text}</div> }
const Thumb = ({ f, style }: { f: string; style: React.CSSProperties }) => <div style={{ position: 'absolute', borderRadius: 26, overflow: 'hidden', ...style }}><Pic name={f} style={{ inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} /></div>

const Learned = ({ t }: { t: number }) => { const a = cue('proof', 'learned', 1, -.1), z = cue('proof', 'tested', 1, -.45), p = go(t, a, .4, soft), q = go(t, z, .3, both), n = Math.round(32437 * go(t, a, 1, soft)); return p <= 0 || q >= 1 ? null : <div style={{ ...mid, position: 'absolute', top: 330, opacity: p * (1 - q), transform: `translateY(${(1 - p) * 40 - q * 40}px)` }}><div style={{ fontSize: 270, lineHeight: 1, fontWeight: 500, letterSpacing: '-.06em', fontVariantNumeric: 'tabular-nums' }}>{n.toLocaleString('en')}</div><div style={{ fontSize: 60, marginTop: 24, color: GREY, letterSpacing: '-.02em' }}>training photos from PetFinder.my listings</div></div> }
const Proof = ({ t }: { t: number }) => { if (t < T.proof || t > T.limits + .5) return null; const o = 1 - go(t, T.limits, .35), d1 = cue('proof', 'right', 1, -.15), d2 = cue('proof', 'right', 2, -.15)
  const col = (x: number, a: number, end: number, n: number, who: string, tested: string, pics: string[], hit: number, base: string) => { const p = go(t, a, .5, soft), c = Math.round(n * go(t, end - .75, .95, expo)); return <div key={who} style={{ position: 'absolute', left: x, top: 400, opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
    {pics.map((f, i) => { const q = go(t, a + .1 + i * .06, .45, soft), h = i === hit ? go(t, end - .5, .45, back) : 0; return <div key={f} style={{ position: 'absolute', left: i * 148, top: (1 - q) * 50 - h * 14, opacity: q, width: 132, height: 132, borderRadius: 34, background: mix('#eef0f2', '#8fbf5c', h) }}><Thumb f={`demo/${f}`} style={{ left: 8, top: 8, width: 116, height: 116 }} /></div> })}
    <div style={{ position: 'absolute', top: 156, fontSize: 250, lineHeight: 1, fontWeight: 500, letterSpacing: '-.06em', fontVariantNumeric: 'tabular-nums', opacity: go(t, end - .75, .2) }}>{c}%</div>
    <div style={{ position: 'absolute', top: 422, width: 760, fontSize: 38, lineHeight: 1.3, color: GREY, opacity: go(t, end, .4) }}>of {tested} {who} found in the top five.<br />Breed and colour alone: {base}</div></div> }
  return <div style={{ opacity: o, transform: `translateX(${-(1 - o) * 120}px)`, position: 'absolute', inset: 0 }}><Line text="Does it really work?" t={t} at={cue('proof', 'does', 1, -.1)} out={cue('proof', 'learned', 1, -.35)} size={150} style={{ ...mid, top: 440 }} /><Learned t={t} /><Line text="Pets from rescuers it had never seen" t={t} at={cue('proof', 'tested', 1, -.12)} size={84} style={{ left: 150, top: 150 }} />
    {Array.from({ length: 11 }, (_, i) => { const a = go(t, cue('proof', 'pets', 1, -.1) + i * .05, .5, soft), z = go(t, d1 - .45 + i * .015, .3, both); return a <= 0 || z >= 1 ? null : <Thumb key={i} f={`demo/${demo[(i * 13 + 3) % demo.length]}`} style={{ left: 150 + i * 150, top: 400 + (1 - a) * 80, width: 132, height: 132, borderRadius: 34, opacity: a * (1 - z) }} /> })}
    {col(150, d1, cue('proof', 'eighty', 1), 89, 'dogs', '694', ['237343008-1.jpg', '802a18435-1.jpg', 'be3247b2c-1.jpg', '89f229ee8-1.jpg', 'e40073625-1.jpg'], 1, '30%')}{col(1010, d2, cue('proof', 'eighty', 2), 83, 'cats', '483', ['630fe24e7-1.jpg', 'ddc94666d-1.jpg', '2ff35ef73-1.jpg', 'f6dc58442-1.jpg', '95e69fe79-1.jpg'], 0, '39%')}</div> }

const Limits = ({ t }: { t: number }) => { if (t < T.limits || t > T.money + .5) return null; const o = 1 - go(t, T.money, .35), a = go(t, T.limits + .15, .6, soft), b = go(t, T.limits + .3, .6, soft), s = cue('limits', 'only', 1, -.2)
  return <div style={{ position: 'absolute', inset: 0, opacity: o, transform: `translateX(${-(1 - o) * 120}px)` }}><Thumb f="gladstone.jpg" style={{ left: 150, top: 310 + (1 - a) * 120, width: 400, height: 400, borderRadius: 48, opacity: a }} /><Thumb f="demo/95e69fe79-1.jpg" style={{ left: 580, top: 310 + (1 - b) * 120, width: 400, height: 400, borderRadius: 48, opacity: b }} />
    <div style={{ position: 'absolute', left: 156, top: 730, fontSize: 36, color: GREY, opacity: a }}>Gladstone</div><div style={{ position: 'absolute', left: 586, top: 730, fontSize: 36, color: GREY, opacity: b }}>Kelabu</div>
    <Line text="They look alike." t={t} at={cue('limits', 'lookalikes', 1, -.1)} out={s - .1} size={104} style={{ left: 1060, top: 390 }} /><Line text="Not the same cat." t={t} at={cue('limits', 'fool', 1, -.1)} out={s - .1} size={104} style={{ left: 1060, top: 510 }} />
    <Line text="Only the owner" t={t} at={s} size={112} style={{ left: 1060, top: 390 }} /><Line text="can say yes." t={t} at={cue('limits', 'say', 1, -.1)} size={112} style={{ left: 1060, top: 516 }} /></div> }

const Cast = ({ t }: { t: number }) => { if (t < T.cast || t > T.end + .5) return null; const w = cue('forecast', 'we', 1, -.35), n = cue('forecast', 'hundred', 1), l = cue('forecast', 'hundred', 2), o = 1 - go(t, T.end, .35), up = go(t, l - .8, .6, both), c = Math.round(187 * go(t, n - .2, 1.1, expo)), h = at('honest', -.1)
  return <div style={{ position: 'absolute', inset: 0, opacity: o }}><Line text="Runs on the phone." t={t} at={cue('forecast', 'runs', 1, -.2)} out={w} size={128} style={{ left: 150, top: 330 }} /><Line text="Model server: RM0" t={t} at={cue('forecast', 'no', 1, -.1)} out={w} size={128} color={DEEP} style={{ left: 150, top: 490 }} />
    <div style={{ position: 'absolute', left: 150, top: lerp(250, 130, up), opacity: go(t, w + .3, .4), transformOrigin: '0 0', transform: `scale(${lerp(1, .5, up)})` }}><div style={{ fontSize: 330, lineHeight: 1, fontWeight: 500, letterSpacing: '-.06em', fontVariantNumeric: 'tabular-nums' }}>RM{c}</div><div style={{ fontSize: lerp(52, 72, up), color: GREY, marginTop: 14 }}>raised a month from 1,000 users</div></div>
    <Line text="With 10,000 users:" t={t} at={cue('forecast', 'with', 1, -.1)} out={l - .85} size={84} color={DEEP} style={{ left: 154, top: 770 }} />
    <div style={{ position: 'absolute', left: 150, top: 440, opacity: go(t, l - .3, .4), transform: `translateY(${(1 - go(t, l - .3, .5, soft)) * 60}px)` }}><div style={{ display: 'inline-block', background: GREEN, borderRadius: 56, padding: '34px 60px 44px' }}><div style={{ fontSize: 270, lineHeight: 1, fontWeight: 500, letterSpacing: '-.06em' }}>RM151</div><div style={{ fontSize: 48, marginTop: 6 }}>goes to care</div></div></div>
    <div style={{ position: 'absolute', left: 1190, top: 480, opacity: go(t, l + .5, .4), fontSize: 44, lineHeight: 1.5, color: GREY }}>RM36 pays for card fees<br />and hosting, with 10,000 users</div>
    <div style={{ position: 'absolute', left: 1190, top: 150, opacity: go(t, w + .5, .4), background: '#fff', borderRadius: 20, padding: '12px 26px', fontSize: 38, fontWeight: 500 }}>Forecast</div>
    {(() => { const k = go(t, l + .7, .6, back); return <div style={{ position: 'absolute', left: 1530, top: 694, width: 300, height: 410, overflow: 'hidden', opacity: k > 0 ? 1 : 0 }}><Pic name="kitten.webp" style={{ left: 0, bottom: 0, width: 283, transformOrigin: '50% 100%', transform: `translateY(${(1 - k) * 400}px) rotate(${Math.sin(t * 1.6) * .8}deg)` }} /></div> })()}
    <Line text="No real money has moved yet. Payments here are simulated." t={t} at={h} size={48} style={{ left: 150, top: 940 }} /></div> }

const End = ({ t }: { t: number }) => { if (t < T.end) return null; const p = go(t, cue('end', "let's", 1, .55), .5, soft); return <><Art t={t} a={T.end + .1} /><Line text="Found a pet?" t={t} at={cue('end', 'found', 1, -.15)} size={106} style={{ left: 130, top: 300 }} /><Line text="Let’s get it home." t={t} at={cue('end', "let's", 1, -.1)} size={106} style={{ left: 130, top: 410 }} />
  <div style={{ position: 'absolute', left: 130, top: 570, opacity: p, transform: `translateY(${(1 - p) * 24}px)` }}><div style={{ display: 'inline-block', background: INK, color: '#fff', borderRadius: 22, padding: '18px 32px 22px', fontSize: 44, fontWeight: 500, letterSpacing: '-.02em' }}>pulang-pets.vercel.app</div></div>
  <div style={{ position: 'absolute', left: 130, right: 130, bottom: 48, fontSize: 28, lineHeight: 1.4, color: GREY, opacity: p }}>Commander was never really lost. He is our test dog. Photos: The White House, HM Treasury (OGL v3.0), Alina Skazka, The Lucky Neko, PetFinder.my Adoption Prediction dataset. AI voice. A hackathon demo, not run by PetFinder.my.</div></> }

const Film = () => { const t = useT(), F = moves(t, F0, finder), H = moves(t, H0, owner), c = cam(t), form = cue('ready', 'photo', 1, .45), saved = cue('ready', "that's", 1, -.05), tap = cue('missing', 'tap', 1, 0), yes = cue('home', 'yes', 1, -.1), tag = place('pets-form', 'tag', 24), vet = place('join', 'vet'), pay = place('join', 'pay'), rep = place('in-ready', 'act'), tell = place('match', 'tell')
  const bezel = t > T.found - .1 && t < cue('found', 'photo', 1, -.3) || t > T.cast - .1 && t < cue('forecast', 'we', 1, .4), bz = t < T.how ? 1 - go(t, cue('found', 'photo', 1, -.6), .2) : 1
  const logo = moves(t, { x: 130, y: 330, w: 150, o: 0 }, [[T.pulang + .15, .5, { o: 1 }], [T.ready, .65, { x: 126, y: 34, w: 44 }], [T.ready + .55, .15, { o: 0 }]]), pop = go(t, T.pulang + .15, .6, back)
  const beam = Math.max(go(t, cue('found', 'photo', 1, .25), .8, both) * (t < T.how + .3 ? 1 : 0)), sunny = moves(t, { ...sq(400, 1150, 500, 30), z: 1, fx: .5, fy: .5, o: 1, rot: 0, cut: 0, gone: 0 } as Look, [[T.none + .1, .8, place('none', 'photo', 24), soft], [T.proof, .35, { x: place('none', 'photo').x - 160, o: 0 }]])
  return <AbsoluteFill style={{ background: PAGE, fontFamily: 'HG', color: INK, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', inset: 0 }}>
    <div style={{ position: 'absolute', inset: 0, transform: `translate(960px,540px) scale(${c.s}) translate(${-c.x}px,${-c.y}px)`, transformOrigin: '0 0' }}>
      <Page t={t} name="pets-empty" from={T.ready + .42} to={form} rise /><Page t={t} name="pets-form" from={form} to={saved} still />
      <Page t={t} name="in-ready" from={saved} to={tap + .9} />
      {/* The tap spreads over the card and turns it black; his photo stays */}
      {t > tap && <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1300, clipPath: t < tap + .75 ? `circle(${1700 * go(t, tap + .03, .7, both)}px at ${rep.x + rep.w * .6}px ${rep.y + rep.h * .6}px)` : undefined }}><Page t={t} name="in-lost" from={tap - 1} to={T.found} still leave /></div>}
      <Page t={t} name="check" from={T.check - .02} to={T.how} leave /><Page t={t} name="match" from={T.match + .22} to={T.home} leave /><Page t={t} name="sent-wait" from={T.home + .2} to={yes} /><Page t={t} name="sent" from={yes} to={T.out + .3} still />
      <Page t={t} name="none" from={T.none + .05} to={T.proof} leave /><Page t={t} name="join" from={cue('money', 'owners', 1, -.28)} to={cue('money', 'month', 1)} /><Page t={t} name="join-vet" from={cue('money', 'month', 1)} to={cue('money', "what's", 1, -.3)} still /><Page t={t} name="member" from={cue('money', "what's", 1, -.3)} to={T.cast} still leave />
      {t > cue('money', 'feeds', 1, -.2) && t < T.cast + .4 && <div style={{ position: 'absolute', left: OX + 842 * K, top: OY + 598 * K, width: 420 * K * go(t, cue('money', 'feeds', 1, -.2), .6), height: 42 * K, borderRadius: 12, background: GREEN, mixBlendMode: 'multiply', opacity: 1 - go(t, T.cast, .3) }} />}
      <Rank t={t} />{t > T.none - .1 && t < T.proof + .5 && <Photo src="sunny.jpg" iw={SUN[0]} ih={SUN[1]} s={sunny} />}
      {t > form && t < saved + .4 && <Photo src="sit.jpg" iw={2400} ih={1600} s={{ ...H0, ...tag, z: 1, o: go(t, form + .1, .35) * (1 - go(t, saved, .3)) }} />}
      <Photo src="sit.jpg" cutSrc="sit-cut.webp" iw={2400} ih={1600} s={H} />
      {bezel && <div style={{ position: 'absolute', left: F.x - 16, top: F.y - 16, width: F.w + 32, height: F.h + 32, borderRadius: 66, background: '#0b0c0d', opacity: bz }} />}
      <Photo src="face.jpg" cutSrc="face-cut.webp" iw={1825} ih={2600} s={F} beam={beam} />
      {t > T.out - .25 && t < T.none + .8 && <Photo src="sit.jpg" iw={2400} ih={1600} s={H} />}
      <Chip t={t} a={cue('match', 'two', 1, -.1)} z={T.home - .1} x={F.x + 18} y={F.y + F.h - 76} text="Feb 2022" /><Chip t={t} a={cue('match', 'two', 1, .05)} z={T.home - .1} x={H.x + 18} y={H.y + H.h - 76} text="Dec 2021" />
      <Cursor t={t} path={[[cue('missing', 'one', 1, -.75), .1, 1300, 1060], [cue('missing', 'one', 1, -.6), .75, rep.x + rep.w * .6, rep.y + rep.h * .6], [tap + .5, .1, rep.x + rep.w * .6, rep.y + rep.h * .6]]} press={[tap]} />
      <Cursor t={t} path={[[T.home - 1.5, .1, 1500, 1000], [T.home - 1.4, .8, tell.x + tell.w * .6, tell.y + tell.h * .6], [T.home - .4, .1, tell.x + tell.w * .6, tell.y + tell.h * .6]]} press={[T.home - .3]} />
      <Cursor t={t} path={[[cue('money', 'ten', 1, -.5), .1, 900, 1000], [cue('money', 'ten', 1, -.4), .8, vet.x + 380, vet.y + 14], [cue('money', 'easy', 1, -.2), .8, pay.x + pay.w * .6, pay.y + pay.h * .6], [cue('money', "what's", 1, -.2), .1, pay.x + pay.w * .6, pay.y + pay.h * .6]]} press={[cue('money', 'month', 1, 0), cue('money', "what's", 1, -.35)]} />
    </div>
    <Art t={t} a={-.35} z={T.ready - .1} /><Frame t={t} />
    <Line text="You found a dog." t={t} at={cue('hook', 'you', 1, -.1)} out={T.pulang - .25} size={106} style={{ left: 130, top: 360 }} /><Line text="It can’t tell you its name." t={t} at={cue('hook', 'it', 1, -.1)} out={at('photo', -.3)} size={66} color={GREY} style={{ left: 132, top: 500 }} /><Line text="But one photo can." t={t} at={at('photo', -.05)} out={T.pulang - .25} size={66} color={DEEP} style={{ left: 132, top: 500 }} />
    {logo.o > 0 && <Pic name="mark.svg" style={{ left: logo.x + logo.w * (1 - pop) / 2, top: logo.y + logo.w * (1 - pop) / 2, width: logo.w * pop, height: logo.w * pop, opacity: logo.o }} />}
    <Line text="Pulang" t={t} at={cue('pulang', 'pulang', 1, -.1)} out={T.ready - .05} size={150} style={{ left: 316, top: 328 }} /><Line text="come home" t={t} at={cue('pulang', 'come', 1, -.1)} out={T.ready - .05} size={96} color={DEEP} style={{ left: 134, top: 516 }} />
    <Line text="A stranger" t={t} at={cue('found', 'a', 1, -.1)} out={cue('found', 'account', 1, -.55)} size={170} style={{ left: 150, top: 300 }} /><Line text="finds him." t={t} at={cue('found', 'finds', 1, -.1)} out={cue('found', 'account', 1, -.55)} size={170} style={{ left: 150, top: 500 }} />
    {[['No account.', 'account'], ['No app.', 'app']].map(([s, w], i) => <Line key={w} text={s} t={t} at={cue('found', w, 1, -.25)} out={T.check - .3} size={170} style={{ left: 150, top: 300 + i * 200 }} />)}
    <Line text="Finding a pet" t={t} at={cue('money', 'finding', 1, -.1)} out={cue('money', 'owners', 1, -.6)} size={150} style={{ ...mid, top: 380 }} /><Line text="is always free." t={t} at={cue('money', 'always', 1, -.2)} out={cue('money', 'owners', 1, -.6)} size={150} color={DEEP} style={{ ...mid, top: 540 }} />
    <Line text="Only the animal" t={t} at={cue('how', 'only', 1, -.1)} out={cue('how', 'markings', 1, -.3)} size={96} style={{ left: 1030, top: 400 }} /><Line text="matters." t={t} at={cue('how', 'matters', 1, -.1)} out={cue('how', 'markings', 1, -.3)} size={96} style={{ left: 1030, top: 510 }} />
    <Numbers t={t} /><Proof t={t} /><Limits t={t} /><Cast t={t} /><End t={t} />
    {t > T.out && t < T.none + .7 && <div style={{ position: 'absolute', inset: 0, transform: `translateY(${H.y < 0 ? H.y : 0}px)` }}><div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 560, background: 'linear-gradient(transparent, rgba(0,0,0,.6))', opacity: go(t, T.out + .35, .4) }} /><Line text="Home." t={t} at={T.out + .42} size={260} color="#fff" style={{ left: 110, top: 760 }} /></div>}
    </div>
    <Steps t={t} /><Audio src={staticFile('mix.wav')} /></AbsoluteFill> }

registerRoot(() => <Composition id="film" component={Film} durationInFrames={Math.round((length + .8) * 60)} fps={60} width={1920} height={1080} />)
