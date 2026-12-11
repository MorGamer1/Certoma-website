import type { Payload } from 'payload'

/**
 * Garante que existe pelo menos um Proprietário. Quando o CMS passa a ter o papel "Proprietário" (antes só havia
 * Administrador e Editor), a conta de Administrador mais antiga passa a Proprietária. É quase de certeza a do André,
 * que criou o CMS; se não for, um Proprietário muda isso em Utilizadores. Corre ao arrancar e só mexe quando não há nenhum.
 */
export async function ensureOwner(payload: Payload): Promise<void> {
  if (process.env.NEXT_PHASE === 'phase-production-build') return
  try {
    const owners = await payload.count({ collection: 'users', where: { role: { equals: 'owner' } }, overrideAccess: true })
    if (owners.totalDocs > 0) return
    const admins = await payload.find({ collection: 'users', where: { role: { equals: 'admin' } }, sort: 'createdAt', limit: 1, depth: 0, overrideAccess: true })
    const first = admins.docs[0] as { id: number | string; email?: string } | undefined
    if (!first) return
    await payload.update({ collection: 'users', id: first.id, data: { role: 'owner' } as never, overrideAccess: true })
    payload.logger.info(`[certoma-cms] ${first.email ?? first.id} passou a Proprietário (era o Administrador mais antigo).`)
  } catch (err) {
    payload.logger.warn(`[certoma-cms] Não foi possível verificar o Proprietário: ${(err as Error)?.message ?? err}`)
  }
}
