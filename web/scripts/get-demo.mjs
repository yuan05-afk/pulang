// Fetches the demo pets' photos for the hosted site. The photos belong to the competition dataset, so they are
// kept in a private store and not in this public repository. `node scripts/get-demo.mjs save` uploads a new set.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { get, put } from '@vercel/blob'

const NAME = 'demo.tar.gz', DIR = 'public/demo', token = process.env.BLOB_READ_WRITE_TOKEN
if (process.argv[2] === 'save') {
  execFileSync('tar', ['-czf', NAME, '-C', 'public', 'demo'])
  await put(NAME, readFileSync(NAME), { access: 'private', token, allowOverwrite: true, contentType: 'application/gzip' }); rmSync(NAME); console.log('Saved the demo photos.')
} else if (existsSync(`${DIR}/pets.json`)) console.log('Demo photos are already here.')
else if (!token) { console.error('The demo photos are not in this repository. Make them from the Kaggle data: see model/README.md.'); process.exit(1) }
else {
  const file = await get(NAME, { access: 'private', token }); if (!file?.stream) throw new Error('The demo photos were not found in the store.')
  writeFileSync(NAME, Buffer.from(await new Response(file.stream).arrayBuffer())); mkdirSync('public', { recursive: true }); execFileSync('tar', ['-xzf', NAME, '-C', 'public']); rmSync(NAME); console.log('Fetched the demo photos.')
}
