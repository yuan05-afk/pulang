import { startPet, trySample } from '../lib/guide'
import { usePets, useSamples } from '../lib/hooks'
import { Pile, Rise, Talk, useSeen } from '../lib/motion'
import { useStore } from '../lib/store'
import { Facts, Photo } from '../lib/ui'

const DOG = ['Hi! I think I took a wrong turn.', 'My human is probably worried.', 'You smell like a kind person.', 'Quick, take my photo!']
const KITTEN = ['Is it dinner time at home yet?', 'I’m not lost. I’m exploring.', 'Psst. Left side is my good side.', 'Take me home, please?']

export default function Home() {
  const { mine } = useStore(), pets = usePets(), samples = useSamples(), mimi = pets.find(p => p.name === 'Mimi'), hitam = pets.find(p => p.name === 'Hitam')
  return <>
    <section className="hero">
      <div className="words">
        <h1><span>Found a pet?</span> <span>Let’s get it home.</span></h1>
        <p className="lead">Take a photo. We compare it with missing pets and show you the closest ones. It is free, and you don’t need an account.</p>
        <div className="acts"><a className="btn" href="#/check">Check a photo</a><button className="btn line" onClick={() => startPet(mine)}>Try it with a sample pet</button><a className="link" href="#/pets">My pet is missing</a></div>
      </div>
      <div className="meadow">
        <Talk className="cutout dog" lines={DOG} hello={1300} side="left"><img src="/pets/dog.webp" alt="A tan dog with a leather collar" width="1000" height="1160" /></Talk>
        <Talk className="cutout kitten" lines={KITTEN}><img src="/pets/kitten.webp" alt="A tabby kitten" width="800" height="1076" /></Talk>
      </div>
    </section>

    <Pile>
      <section className="panel">
        <div className="inner"><Rise className="head"><h2>Try it with one of these</h2><p>Pick a photo. The real photo check runs on your device.</p></Rise>
          <div className="picks">{samples.filter(s => !s.miss).map((s, i) => <Rise key={s.photo} delay={i * 70}><Talk lines={s.says}><button onClick={() => trySample(s, i)}><Photo src={s.photo} alt="" /><span>{s.label}</span></button></Talk></Rise>)}</div></div>
      </section>
      {mimi && samples[0] ? <SamePet profile={mimi.photos[0]} found={samples[0].photo} /> : <section className="panel ink" />}
      <section className="panel">
        <div className="inner split">
          <Rise className="words"><h2>Protect your pet. Help a rescue.</h2>
            <p className="lead">Members keep their pet’s photos ready in case it ever goes missing. Their monthly fee helps pay for food and vet care for rescue animals.</p>
            <a className="btn" href="#/join">See membership</a></Rise>
          <Rise delay={120} className="perch"><Talk className="cutout cat" lines={['RM10? I’m worth at least eleven.', 'I keep my photos up to date. Do you?', 'Some of it buys fish, right?']} side="left"><img src="/pets/cat.webp" alt="A black and white cat resting its paws on the card below" width="900" height="797" /></Talk>
            <div className="card"><Facts rows={[['Price', 'RM10 a month'], ['Your pet', 'Photos ready to search from day one'], ['Rescue', 'A receipt shows where your money went'], ['Always free', 'Checking a photo and reporting a missing pet']]} /></div></Rise>
        </div>
      </section>
      <section className="panel soft">
        <div className="inner split">
          <Rise className="words"><h2>Neighbours can help too</h2>
            <p className="lead">Clinics and pet shops can support missing-pet alerts near them. Their name appears under the alert, and their payment goes to rescue care.</p></Rise>
          {hitam && <Rise delay={160} className="notice"><Talk lines={['That’s me! Tell everyone.', 'I answer to “Hitam”. And to snacks.']} side="left"><Photo src={hitam.photos[0]} alt={`${hitam.name}, a demo dog`} /></Talk>
            <div><p className="notice-top">Missing near you</p><h3>{hitam.name}</h3><p>{hitam.about}. {hitam.area}.</p><p className="quiet">Example alert, supported by Klinik Contoh, a made-up clinic.</p></div></Rise>}
        </div>
      </section>
    </Pile>

    <section className="panel green close">
      <Rise className="words"><h2>Someone is looking for them.</h2><p className="lead">If you see a pet that looks lost, one photo is enough to start.</p><a className="btn" href="#/check">Check a photo</a></Rise>
      <Talk className="cutout peek" lines={['Did somebody say “home”?', 'I heard “walk”. Did you say “walk”?', 'Just checking on you.']}><img src="/pets/peek.webp" alt="" width="1500" height="622" loading="lazy" /></Talk>
    </section>
  </>
}

function SamePet({ profile, found }: { profile: string; found: string }) {
  const [ref, seen] = useSeen<HTMLDivElement>()
  return <section className="panel ink">
    <div className="inner split" ref={ref}>
      <Rise className="words"><h2>Two photos, one pet</h2>
        <p className="lead">A pet can look different in each photo. The check ignores the room and looks at the animal, then puts the likeliest pets first.</p>
        <p className="lead">The owner always makes the final decision.</p></Rise>
      <div className="pair" data-run={seen || undefined}>
        <Talk lines={['This is my official portrait.', 'The cushion was my idea.']} side="left"><Photo src={profile} alt="Mimi lying on a cushion" /><p>Mimi’s profile photo</p></Talk>
        <Talk lines={['New wall. Same me.', 'You found me! Obviously.']}><Photo src={found} alt="Mimi sitting by a wall" /><p>Mimi in a new place</p></Talk>
        <span className="verdict"><i />Same cat</span>
      </div>
    </div>
  </section>
}
