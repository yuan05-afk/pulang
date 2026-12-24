import { answer, body, id, limit, owner, picture, Refusal, sql, text, vector } from './_shared.js'

const MOST = 6

/** The signed-in owner's pets, with the numbers made by this version of the photo check. */
export const GET = answer(async r => {
  const me = await owner(r), model = text(new URL(r.url).searchParams.get('model'), 40)
  const rows = await sql()`select p.id, p.name, p.kind, p.about, p.area, p.lost, array_agg(f.photo order by f.n) photos, json_agg(f.v::text order by f.n) vectors
    from pets p join pet_photos f on f.pet = p.id where p.owner = ${me} and p.model = ${model} group by p.id order by p.created_at desc`
  return { pets: rows.map(({ vectors, ...pet }) => ({ pet: { ...pet, mine: true }, vectors: (vectors as string[]).map(v => JSON.parse(v)) })) }
})

export const POST = answer(async r => {
  const b = await body(r), me = await owner(r); await limit(me, 'save', 20)
  const name = text(b.name, 30), about = text(b.about, 80), area = text(b.area, 40), model = text(b.model, 40), { kind, lost, photos, vectors } = b
  if (!name || (kind !== 'dog' && kind !== 'cat')) throw new Refusal(400, 'Please add a name, and choose cat or dog.')
  if (!Array.isArray(photos) || !Array.isArray(vectors) || !photos.length || photos.length > 3 || photos.length !== vectors.length ) throw new Refusal(400, 'Please add one to three photos.')
  // with "replaces", new photos take the place of an older version of the same pet, in one step
  const vs = vectors.map(vector), old = b.replaces === undefined ? null : id(b.replaces); photos.forEach(picture)
  const [{ n }] = await sql()`select count(*)::int n from pets where owner = ${me} and id is distinct from ${old}::uuid` as { n: number }[]
  if (n >= MOST) throw new Refusal(400, `This demo keeps up to ${MOST} pets for each person. Remove one first.`)
  const [row] = await sql()`with gone as (delete from pets where id = ${old}::uuid and owner = ${me}), p as (insert into pets (owner, name, kind, about, area, lost, model) values (${me}, ${name}, ${kind}, ${about}, ${area}, ${lost === true}, ${model}) returning id),
    f as (insert into pet_photos (pet, n, photo, v) select p.id, x.n - 1, x.photo, x.v::vector from p, unnest(${photos}::text[], ${vs}::text[]) with ordinality x(photo, v, n)) select id from p`
  return { id: row.id }
})

export const PATCH = answer(async r => {
  const b = await body(r), me = await owner(r); if (typeof b.lost !== 'boolean') throw new Refusal(400, 'Missing or home?')
  if (!(await sql()`update pets set lost = ${b.lost} where id = ${id(b.id)} and owner = ${me} returning id`).length) throw new Refusal(404, 'We could not find that pet.')
})

export const DELETE = answer(async r => {
  const b = await body(r), me = await owner(r)
  if (!(await sql()`delete from pets where id = ${id(b.id)} and owner = ${me} returning id`).length) throw new Refusal(404, 'We could not find that pet.')
})
