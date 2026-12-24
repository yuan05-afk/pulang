/** Rules for photos of found pets. The server and the browser use the same ones. */
export const DAYS = 30 // how long a found photo is kept
/** Two photos this alike are the same picture sent twice. In 10,358 pairs of different photos of one pet, 2 in 10,000 were wrongly called a repeat. It caught 53 of 61 near copies. */
export const ALIKE = .98
/** A sponsor pays for this many found photos from one person each day. */
export const MOST_A_DAY = 3
