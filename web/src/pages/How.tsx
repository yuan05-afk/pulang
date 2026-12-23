import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useResults, useStory } from '../lib/hooks'
import { Count, Rise, Segments, Talk, useSeen } from '../lib/motion'

const STEPS = [['Someone takes a photo', 'Any clear phone photo works. It stays on their device.'], ['The room disappears', 'We cut out the animal, so a familiar sofa or wall can’t trick the check.'], ['Markings become numbers', 'The animal is turned into 192 numbers. Only these numbers are sent, never the photo.'], ['The closest pets come first', 'We show up to five, or none if nothing is close. The owner makes the final decision.']]

export default function How() {
  const story = useStory(), results = useResults(), [at, setAt] = useState(0), [kind, setKind] = useState<'Cats' | 'Dogs'>('Cats'), steps = useRef<HTMLOListElement>(null), [bars, seen] = useSeen<HTMLDivElement>()
  useEffect(() => {
    // the current step is the last one whose top has passed a line on the screen, so a fast scroll can't skip a step
    const past = new Set<number>(), io = new IntersectionObserver(es => { for (const e of es) { const i = +(e.target as HTMLElement).dataset.i!; if (e.isIntersecting) past.add(i); else past.delete(i) } setAt(Math.max(0, ...past)) }, { rootMargin: `99999px 0px ${innerWidth > 760 ? '-50%' : '-28%'} 0px` })
    for (const c of steps.current!.children) io.observe(c); return () => io.disconnect()
  }, [])
  const row = results?.rows.find(r => r.kind === kind)
  return <>
    <section className="page how-top"><div className="head"><h1>How the photo check works</h1><p className="lead">Follow one photo from the street to its owner.</p></div></section>
    <section className="panel story"><div className="inner">
      <div className="stage" data-at={at} aria-hidden="true">{story && <>
        <img className="s-photo" src={story.photo} alt="" /><img className="s-cut" src={story.cut} alt="" />
        <div className="s-bars">{story.bars.map((b, i) => <i key={i} style={{ '--b': b, '--i': i % 16 + Math.floor(i / 16) } as CSSProperties} />)}</div>
        <ol className="s-list">{story.list.map((p, i) => <li key={p.name} style={{ '--i': i } as CSSProperties}><img src={p.photo} alt="" /><b>{p.name}</b><span style={{ '--s': p.score } as CSSProperties} /></li>)}</ol></>}</div>
      <ol className="tale" ref={steps}>{STEPS.map(([h, p], i) => <li key={h} data-i={i} data-on={at === i || undefined}><div><h2>{h}</h2><p className="lead">{p}</p></div></li>)}</ol>
    </div></section>
    <section className="panel ink"><div className="inner split" ref={bars}>
      <Rise className="words"><h2>How often is it right?</h2><p className="lead">We tested it on pets and rescuers it had never seen, and counted how often the right pet was in the first five.</p>
        <Segments label="Kind of pet" value={kind} options={[['Cats', 'Cats'], ['Dogs', 'Dogs']]} onChange={setKind} /></Rise>
      {row && <div className="tests" data-run={seen || undefined}>{row.steps.map((s, i) => <div key={s.label} data-best={i === row.steps.length - 1 || undefined} style={{ '--p': s.top5, '--i': i } as CSSProperties}><p><span>{s.label}</span><b><Count to={Math.round(s.top5 * 100)} on={seen} suffix="%" /></b></p><i /></div>)}
        <p className="quiet">{row.pets.toLocaleString('en')} {kind.toLowerCase()} to choose from. {results!.note}</p></div>}
    </div></section>
    <section className="panel"><div className="inner split">
      <Rise className="words"><h2>Where it can be wrong</h2><p className="lead">A match is a suggestion. A microchip scan at a vet is still the best proof.</p><a className="link" href="#/check?sample=5">See a photo it gets wrong</a>
        <Talk className="cutout dog small" lines={['I was a puppy in that photo!', 'I had a haircut. Be nice.', 'It was dark, okay?']}><img src="/pets/dog.webp" alt="" width="1000" height="1160" loading="lazy" /></Talk></Rise>
      <dl className="limits">{[['Lookalikes', 'Some pets share almost the same coat. Plain brown dogs did worst in our test.'], ['Growing up', 'Pets change as they grow, get a haircut or recover from illness.'], ['Poor photos', 'Dark, blurry or far-away photos lead to more mistakes.'], ['Brothers and sisters', 'Animals from one litter can look almost the same.']].map(([h, p], i) => <Rise key={h} delay={i * 70}><dt>{h}</dt><dd>{p}</dd></Rise>)}</dl>
    </div></section>
  </>
}
