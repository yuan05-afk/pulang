export type Pixels = { w: number; h: number; c: number; d: Float32Array }

/** Reads a photo into numbers, at most 1280 on the long side. Runs beside the page, or on it in browsers that cannot draw anywhere else. */
export function pixels(img: ImageBitmap): Pixels {
  const k = Math.min(1, 1280 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k))
  const c = typeof OffscreenCanvas === 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h)
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h)
  const s = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 3)
  for (let i = 0, j = 0; i < s.length; i += 4) { d[j++] = s[i]; d[j++] = s[i + 1]; d[j++] = s[i + 2] }
  return { w, h, c: 3, d }
}
