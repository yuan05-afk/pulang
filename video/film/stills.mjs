// node stills.mjs <seconds,seconds,...> <output sheet.png>
import { selectComposition, renderStill, openBrowser } from '@remotion/renderer'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync } from 'node:fs'
const at = process.argv[2].split(',').map(Number), exe = 'C:/Program Files/Google/Chrome/Application/chrome.exe', b = await openBrowser('chrome', { browserExecutable: exe }), o = { serveUrl: 'bundle', puppeteerInstance: b, browserExecutable: exe }, c = await selectComposition({ ...o, id: 'film' })
console.log('film', (c.durationInFrames / 60).toFixed(1), 's'); rmSync('out/st', { recursive: true, force: true }); mkdirSync('out/st', { recursive: true }); const jobs = at.map((s, i) => [s, i]), work = async () => { let j; while (j = jobs.shift()) try { await renderStill({ ...o, composition: c, frame: Math.round(j[0] * 60), scale: 1 / 3, imageFormat: 'png', output: `out/st/${String(j[1]).padStart(2, '0')}.png` }) } catch (e) { console.log("FAILED at", j[0], "s:", String(e.message).slice(0, 260)) } }
{ const [s, i] = jobs.shift(); await renderStill({ ...o, composition: c, frame: Math.round(s * 60), scale: 1 / 3, imageFormat: "png", output: `out/st/${String(i).padStart(2, "0")}.png`, timeoutInMilliseconds: 60000 }) }
await Promise.all([work(), work(), work()]); await b.close({ silent: true })
const n = at.length, cols = 4; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', 'out/st/%02d.png', '-vf', `tile=${cols}x${Math.ceil(n / cols)}:padding=6:color=black`, '-frames:v', '1', process.argv[3]])
