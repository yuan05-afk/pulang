import { answer, body, id, limit, owner, picture, Refusal, sql, text, vector } from './_shared.js'
import { ALIKE, DAYS, MOST_A_DAY } from '../src/lib/rules.js'

/** Photos of found pets that nobody has claimed. They are deleted after 30 days.
 *  A photo is only ever shown to someone who reported a similar pet missing, and leaving one needs an account. */
const NEAR = .55, KEPT = 20, tidy = () => sql()`delete from found where at < now() - make_interval(days => ${DAYS})`

/** Found photos that look like the signed-in owner's missing pets. */
export const GET = answer(async r => {
  const me = await owner(r), model = text(new URL(r.url).searchParams.get('model'), 40); await limit(me, 'watch', 60); await tidy()
  const [count, near] = await Promise.all([sql()`select count(*)::int n from found where model = ${model}`,
    sql()`select * from (select p.id pet, f.id, f.photo, f.area, f.at, max(-(f.v <#> x.v)) score from pets p join pet_photos x on x.pet = p.id join found f on f.model = p.model
      where p.owner = ${me} and p.lost and p.model = ${model} group by p.id, f.id) s where score > ${NEAR} order by score desc limit 20`])
  return { count: count[0].n, near }
})

export const POST = answer(async r => {
  const b = await body(r, 260_000), me = await owner(r), v = vector(b.vector), photo = picture(b.photo), area = text(b.area, 40), model = text(b.model, 40); await limit(me, 'leave', 10); await tidy()
  const [had] = await sql()`select exists(select 1 from found where model = ${model} and -(v <#> ${v}::vector) > ${ALIKE}) again, count(*) filter (where owner = ${me})::int kept, count(*) filter (where owner = ${me} and at > now() - interval '1 day')::int today from found`
  if (had.again) return { id: null, why: 'repeat' }
  if (had.kept >= KEPT) throw new Refusal(400, `This demo keeps up to ${KEPT} found photos for each person.`)
  const [row] = await sql()`insert into found (owner, photo, area, model, v) values (${me}, ${photo}, ${area}, ${model}, ${v}::vector) returning id`
  return { id: row.id, why: had.today >= MOST_A_DAY ? 'many' : 'counted' }
})

/** The finder takes a photo back. */
export const DELETE = answer(async r => {
  const b = await body(r), me = await owner(r)
  if (!(await sql()`delete from found where id = ${id(b.id)} and owner = ${me} returning id`).length) throw new Refusal(404, 'We could not find that photo.')
})
