/** What the money can pay for, at prices Malaysian rescuers have published. They are price sources, not partners. */
export const CARE = [
  { name: 'Food for shelter dogs', cost: 50, one: 'dog fed for a month', many: 'dogs fed for a month', act: 'feed a shelter dog for a month' },
  { name: 'Vaccines for kittens and puppies', cost: 50, one: 'pet vaccinated', many: 'pets vaccinated', act: 'vaccinate a kitten or puppy' },
  { name: 'Neutering for stray cats', cost: 120, one: 'stray cat neutered', many: 'stray cats neutered', act: 'neuter a stray cat' },
] as const
export const PRICE = 10, FEE = 1, LEFT = PRICE - FEE
/** The made-up sponsor pays this for each real found photo. */
export const SPONSOR = 'Klinik Contoh', PER_PHOTO = 1
export const rm = (n: number) => `RM${n.toLocaleString('en', { minimumFractionDigits: 2 })}`
