import type { Pet } from './model'

const W = 1080, H = 1527, load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
/** Draws a missing-pet poster in the shape of an A4 page. The phone number is only drawn here. It is never saved or sent. */
export async function drawPoster(c: HTMLCanvasElement, pet: Pet, phone: string) {
  const [photo, code] = await Promise.all([load(pet.photos[0]), load('/qr.svg'), document.fonts.load('600 80px "Host Grotesk Variable"')]), g = c.getContext('2d')!; c.width = W; c.height = H
  const font = (size: number, weight = 500) => { g.font = `${weight} ${size}px "Host Grotesk Variable", system-ui, sans-serif`; g.letterSpacing = `${-size * .03}px` }
  /** Writes text on as many lines as allowed, making it smaller until it fits. */
  const write = (t: string, x: number, y: number, w: number, size: number, lines: number, weight?: number) => {
    for (;; size -= 2) {
      font(size, weight); const out: string[] = []; let line = ''
      for (const word of t.split(/\s+/)) { const next = line ? `${line} ${word}` : word; if (g.measureText(next).width > w && line) { out.push(line); line = word } else line = next }
      out.push(line); if (size > 24 && (out.length > lines || out.some(l => g.measureText(l).width > w))) continue
      out.forEach((l, i) => g.fillText(l, x, y + size + i * size * 1.18, w)); return y + size * 1.18 * out.length
    }
  }
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#0b0c0d'; g.textBaseline = 'alphabetic'; font(172, 600); g.fillText('MISSING', 56, 200)
  const top = 250, tall = 740, s = Math.max((W - 112) / photo.width, tall / photo.height), w = (W - 112) / s, h = tall / s
  g.save(); g.beginPath(); g.roundRect(56, top, W - 112, tall, 44); g.clip(); g.drawImage(photo, (photo.width - w) / 2, (photo.height - h) * .3, w, h, 56, top, W - 112, tall); g.restore()
  let y = write(pet.name, 56, 1020, 640, 108, 1, 600) + 6; g.fillStyle = '#33383c'
  if (pet.about) y = write(pet.about, 56, y, 640, 44, 2) + 4; if (pet.area) y = write(`Near ${pet.area}`, 56, y, 640, 44, 1)
  g.fillStyle = '#0b0c0d'; if (phone) write(phone, 56, Math.max(y + 24, 1370), 640, 76, 1, 600)
  g.fillStyle = '#c5e0a4'; g.beginPath(); g.roundRect(740, 1030, 284, 441, 36); g.fill(); g.drawImage(code, 764, 1054, 236, 236); g.fillStyle = '#0b0c0d'; write('Seen this pet? Scan and check a photo. It is free.', 764, 1306, 240, 31, 4)
}
