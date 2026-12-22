import { answer, body, limit, sql, text, vector, visitor } from './_shared.js'

/** Compares one photo's numbers with every pet reported missing. The photo itself is never sent here.
 *  Pets that look nothing like it stay private: only their number is returned. */
const NEAR = .55
export const POST = answer(async r => {
  const b = await body(r, 20_000), v = vector(b.vector), model = text(b.model, 40); await limit(visitor(r), 'search', 100)
  const [count, rows] = await Promise.all([
    sql()`select count(*) filter (where kind = 'dog')::int dog, count(*) filter (where kind = 'cat')::int cat from pets where lost and model = ${model}`,
    sql()`select * from (select distinct on (p.id) p.id, p.name, p.kind, p.about, p.area, f.photo, -(f.v <#> ${v}::vector) score from pets p join pet_photos f on f.pet = p.id
      where p.lost and p.model = ${model} order by p.id, f.v <#> ${v}::vector) best where score > ${NEAR} order by score desc limit 10`])
  return { count: count[0], near: rows.map(({ photo, score, ...pet }) => ({ pet: { ...pet, photos: [photo], lost: true }, photo, score })) }
})
