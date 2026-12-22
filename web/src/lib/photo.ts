export class PhotoError extends Error { name = 'PhotoError' }
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

/** Opens a photo, or explains in plain words why it cannot be used. */
export async function openPhoto(file: File): Promise<ImageBitmap> {
  if (/heic|heif/i.test(file.type + file.name)) throw new PhotoError('This phone photo is in HEIC format. Please choose a JPG or take a new photo here.')
  if (!TYPES.includes(file.type)) throw new PhotoError('Please choose a photo (JPG, PNG or WebP).')
  if (file.size > 15e6) throw new PhotoError('This photo is over 15 MB. Please choose a smaller one.')
  let img: ImageBitmap
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { throw new PhotoError('We could not open this photo. Please try another one.') }
  if (Math.min(img.width, img.height) < 120) throw new PhotoError('This photo is too small to compare. Please use a larger one.')
  if (flat(img)) throw new PhotoError('This photo looks blank or very dark. Please take it again in better light.')
  return img
}

function sample(img: CanvasImageSource, n: number) {
  const c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, n, n)
  return g.getImageData(0, 0, n, n).data
}

function flat(img: ImageBitmap) {
  const d = sample(img, 32); let s = 0, q = 0; const n = d.length / 4
  for (let i = 0; i < d.length; i += 4) { const y = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; s += y; q += y * y }
  return Math.sqrt(q / n - (s / n) ** 2) < 6
}

export function shrink(img: ImageBitmap, max = 720) {
  const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', .82)
}
