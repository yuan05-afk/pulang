/// <reference lib="webworker" />
import * as ort from 'onnxruntime-web/wasm'
import engine from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { VERSION } from './version'

/** Runs away from the page, so animations stay smooth. Browsers shrink photos in their own ways, so every step is
 *  written out here to give the same numbers as model/crop_pets.py and model/common.py. */
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225], CUT = 320, CROP = 256, SIZE = 224, BYTES = 28_080_000 // both model files together, for the percentage only
type Pixels = { w: number; h: number; c: number; d: Float32Array }
let ready: Promise<{ cutter: ort.InferenceSession; model: ort.InferenceSession }> | null = null
const load = () => ready ??= (async () => {
  ort.env.wasm.wasmPaths = { mjs: engine, wasm } // extra threads must start the engine's own file; bundled, they would start a copy of this one and hang
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1
  let got = 0, said = -1
  const open = async (u: string) => { // read in pieces, so the page can show how far the download is
    const r = await fetch(u); if (!r.ok || !r.body) throw new Error(`Could not load ${u}`)
    const parts: Uint8Array[] = []; let n = 0
    for (const from = r.body.getReader(); ;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; got += value.length; const p = Math.min(99, Math.floor(got / BYTES * 100)); if (p > said) { said = p; postMessage({ loaded: p / 100 }) } }
    const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length }
    return ort.InferenceSession.create(all, { executionProviders: ['wasm'] })
  }
  const [cutter, model] = await Promise.all([open('/models/find-animal.onnx'), open(`/models/photo-check.onnx?v=${VERSION}`)])
  postMessage({ loaded: 1 }); return { cutter, model }
})().catch(e => { ready = null; throw e })

function pixels(img: ImageBitmap): Pixels {
  const k = Math.min(1, 1280 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k))
  const g = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h)
  const s = g.getImageData(0, 0, w, h).data, d = new Float32Array(w * h * 3)
  for (let i = 0, j = 0; i < s.length; i += 4) { d[j++] = s[i]; d[j++] = s[i + 1]; d[j++] = s[i + 2] }
  return { w, h, c: 3, d }
}

/** Smooth resize that averages every pixel it covers (Pillow's BILINEAR). */
function resize(p: Pixels, W: number, H: number): Pixels {
  const pass = (s: Pixels, n: number, flat: boolean): Pixels => {
    const len = flat ? s.w : s.h, k = len / n, r = Math.max(k, 1), w = flat ? n : s.w, h = flat ? s.h : n, d = new Float32Array(w * h * s.c)
    for (let o = 0; o < n; o++) {
      const mid = (o + .5) * k, a = Math.max(0, Math.round(mid - r)), b = Math.min(len, Math.round(mid + r)), f = new Float64Array(b - a); let sum = 0
      for (let i = a; i < b; i++) sum += f[i - a] = Math.max(0, 1 - Math.abs((i + .5 - mid) / r))
      for (let q = 0; q < (flat ? h : w); q++) for (let c = 0; c < s.c; c++) {
        let v = 0; for (let i = a; i < b; i++) v += f[i - a] * s.d[((flat ? q * s.w + i : i * s.w + q)) * s.c + c]
        d[(flat ? q * w + o : o * w + q) * s.c + c] = v / sum
      }
    }
    return { w, h, c: s.c, d }
  }
  return pass(pass(p, W, true), H, false)
}

/** Average blocks of k by k pixels. */
function reduce(p: Pixels, k: number): Pixels {
  if (k < 2) return p
  const w = Math.ceil(p.w / k), h = Math.ceil(p.h / k), d = new Float32Array(w * h * p.c)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const x1 = Math.min(p.w, (x + 1) * k), y1 = Math.min(p.h, (y + 1) * k), n = (x1 - x * k) * (y1 - y * k)
    for (let c = 0; c < p.c; c++) { let v = 0; for (let j = y * k; j < y1; j++) for (let i = x * k; i < x1; i++) v += p.d[(j * p.w + i) * p.c + c]; d[(y * w + x) * p.c + c] = v / n }
  }
  return { w, h, c: p.c, d }
}

/** Cut a square out of a picture. Anything outside the picture gets the fill value. */
function cut(p: Pixels, x0: number, y0: number, w: number, h: number, fill: number, cubic: boolean): Pixels {
  const d = new Float32Array(CROP * CROP * p.c).fill(fill), clamp = (v: number, n: number) => Math.max(0, Math.min(n - 1, v))
  const f = cubic ? (t: number) => [-.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3] : (t: number) => [0, 1 - t, t, 0]
  for (let y = 0; y < CROP; y++) for (let x = 0; x < CROP; x++) {
    const u = x0 + (x + .5) * w / CROP, v = y0 + (y + .5) * h / CROP; if (u < 0 || v < 0 || u >= p.w || v >= p.h) continue
    const i = Math.floor(u - .5), j = Math.floor(v - .5), a = f(u - .5 - i), b = f(v - .5 - j)
    for (let c = 0; c < p.c; c++) { let s = 0; for (let m = 0; m < 4; m++) if (b[m]) for (let n = 0; n < 4; n++) if (a[n]) s += b[m] * a[n] * p.d[(clamp(j + m - 1, p.h) * p.w + clamp(i + n - 1, p.w)) * p.c + c]; d[(y * CROP + x) * p.c + c] = Math.max(0, Math.min(255, s)) }
  }
  return { w: CROP, h: CROP, c: p.c, d }
}

/** Outline of the animal, 0 to 255, on a 320x320 grid. */
async function outline(p: Pixels, cutter: ort.InferenceSession): Promise<Pixels> {
  const { d } = resize(p, CUT, CUT), n = CUT * CUT, x = new Float32Array(3 * n); let top = 1; for (const v of d) top = Math.max(top, v)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) x[k * n + i] = (d[i * 3 + k] / top - MEAN[k]) / STD[k]
  const m = (await cutter.run({ [cutter.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, CUT, CUT]) }))[cutter.outputNames[0]].data as Float32Array
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]) }
  return { w: CUT, h: CUT, c: 1, d: Float32Array.from(m.subarray(0, n), v => (v - lo) / (hi - lo + 1e-6) * 255) }
}

/** Square around the animal with a small margin, or null when no clear animal is found. */
function box({ d: m }: Pixels, w: number, h: number) {
  const cols = new Uint32Array(CUT), rows = new Uint32Array(CUT); let on = 0
  for (let i = 0; i < m.length; i++) if (m[i] > 127.5) { on++; cols[i % CUT]++; rows[Math.floor(i / CUT)]++ }
  if (on <= .02 * m.length || on >= .95 * m.length) return null
  const at = (c: Uint32Array, q: number) => { let s = 0; const stop = q * (on - 1); for (let i = 0; i < CUT; i++) { s += c[i]; if (s > stop) return i } return CUT - 1 }
  const x0 = at(cols, .005) / CUT * w, x1 = at(cols, .995) / CUT * w, y0 = at(rows, .005) / CUT * h, y1 = at(rows, .995) / CUT * h, side = Math.max(x1 - x0, y1 - y0) * 1.12
  return { x: (x0 + x1 - side) / 2, y: (y0 + y1 - side) / 2, side }
}

async function read(id: number, img: ImageBitmap) {
  const { cutter, model } = await load(), say = (step: string) => postMessage({ id, step })
  say('find'); const p = pixels(img), m = await outline(p, cutter), b = box(m, p.w, p.h); let pet: Pixels, mask: Pixels | null = null
  if (b) {
    const k = Math.max(1, Math.floor(b.side / (CROP * 1.5))), sx = CUT / p.w, sy = CUT / p.h
    pet = cut(reduce(p, k), b.x / k, b.y / k, b.side / k, b.side / k, 128, true); mask = resize(cut(m, b.x * sx, b.y * sy, b.side * sx, b.side * sy, 0, false), SIZE, SIZE)
  } else pet = resize(p, CROP, CROP)
  say('read'); const { d } = resize(pet, SIZE, SIZE), n = SIZE * SIZE, x = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) { const on = !mask || mask.d[i] >= 127.5; for (let k = 0; k < 3; k++) x[k * n + i] = ((on ? d[i * 3 + k] / 255 : .5) - MEAN[k]) / STD[k] }
  return Float32Array.from((await model.run({ [model.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, SIZE, SIZE]) }))[model.outputNames[0]].data as Float32Array)
}

let line: Promise<unknown> = Promise.resolve() // one photo at a time
self.onmessage = ({ data }: MessageEvent<{ id: number; img?: ImageBitmap }>) => {
  line = line.then(async () => {
    try { if (!data.img) await load(); postMessage({ id: data.id, vector: data.img ? await read(data.id, data.img) : null }) }
    catch (e) { postMessage({ id: data.id, error: e instanceof Error ? e.message : String(e) }) }
  })
}
