// Cria o .env a partir do .env.example no primeiro arranque, com um PAYLOAD_SECRET aleatório.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'

if (!existsSync('.env')) {
  const base = readFileSync('.env.example', 'utf8')
  writeFileSync('.env', base.replace(/^PAYLOAD_SECRET=.*$/m, `PAYLOAD_SECRET=${randomBytes(32).toString('hex')}`))
  console.log('[certoma-cms] .env criado com um segredo novo.')
}
mkdirSync('data', { recursive: true })
mkdirSync('media', { recursive: true })
