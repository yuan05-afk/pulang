import react from '@vitejs/plugin-react'
import { existsSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import host from './vercel.json' with { type: 'json' }

// The same headers as on the host. The first two let the browser use several processor threads, which makes the photo check faster.
const headers = Object.fromEntries(host.headers[0].headers.filter(h => h.key.startsWith('Cross-Origin')).map(h => [h.key, h.value]))

/** Runs the files in api/ on the development server, the way Vercel does. */
const api = (): Plugin => ({
  name: 'api', configureServer(server) {
    server.middlewares.use((req, _, next) => { delete req.headers['if-none-match']; next() }) // a short "not changed" answer has no headers, and Safari then blocks the worker
    Object.assign(process.env, loadEnv('development', import.meta.dirname, ''))
    server.middlewares.use('/api', async (req, res) => {
      const url = new URL(req.originalUrl!, `http://${req.headers.host}`), file = `${import.meta.dirname}/api/${url.pathname.slice(5)}.ts`
      if (!/^\/api\/[a-z]+$/.test(url.pathname) || !existsSync(file)) { res.statusCode = 404; res.end(); return }
      const parts: Buffer[] = []; for await (const c of req) parts.push(c as Buffer)
      const run = (await server.ssrLoadModule(file))[req.method!] as ((r: Request) => Promise<Response>) | undefined
      if (!run) { res.statusCode = 405; res.end(); return }
      const out = await run(new Request(url, { method: req.method, headers: req.headers as Record<string, string>, body: parts.length ? Buffer.concat(parts) : undefined }))
      res.statusCode = out.status; out.headers.forEach((v, k) => { res.setHeader(k, v) }); res.end(Buffer.from(await out.arrayBuffer()))
    })
  },
})

// https://vite.dev/config/
export default defineConfig({ plugins: [react(), api()], server: { headers }, preview: { headers }, worker: { format: 'es' } })
