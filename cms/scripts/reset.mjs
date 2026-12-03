// Apaga a base de dados SQLite local e os ficheiros enviados, para recomeçar do zero.
import { rmSync } from 'node:fs'

rmSync('data', { recursive: true, force: true })
rmSync('media', { recursive: true, force: true })
console.log('[certoma-cms] data/ e media/ apagados. Corre "npm run dev" e depois "npm run seed".')
