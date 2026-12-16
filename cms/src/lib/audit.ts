/**
 * Quem fez cada alteração: campos "Criado por", "Alterado por" e "Por onde" (admin, chave REST ou MCP).
 * Preenchidos sozinhos ao guardar; ficam também em cada versão (histórico) das coleções com versões.
 * O Painel ("Atividade recente") e o separador Versões mostram estes dados.
 */
import type { CollectionBeforeChangeHook, Field, PayloadRequest } from 'payload'

type AnyUser = { id: number | string; collection?: string; account?: unknown; label?: string } | null | undefined

async function who(req: PayloadRequest): Promise<{ user: number | string | null; via: string }> {
  const u = req.user as AnyUser
  const ctx = (req.context ?? {}) as { accessKey?: { id: number | string } }
  if (!u) return { user: null, via: 'sistema' }
  // Pedido REST com chave de acesso: req.user é a própria chave; a conta é a dona da chave
  if (u.collection === 'access-keys') {
    const acc = u.account && typeof u.account === 'object' ? (u.account as { id: number | string }).id : (u.account as number | string)
    return { user: acc ?? null, via: `chave «${u.label ?? u.id}» · REST` }
  }
  // MCP: a conta vem em req.user e a chave em req.context.accessKey
  if (ctx.accessKey) {
    let label = String(ctx.accessKey.id)
    try {
      const k = (await req.payload.findByID({ collection: 'access-keys', id: ctx.accessKey.id, depth: 0, overrideAccess: true, req })) as { label?: string }
      label = k.label ?? label
    } catch {
      /* chave apagada entretanto */
    }
    return { user: u.id, via: `chave «${label}» · MCP` }
  }
  return { user: u.id, via: 'admin' }
}

export const auditFields: Field[] = [
  {
    name: 'createdBy',
    label: 'Criado por',
    type: 'relationship',
    relationTo: 'users',
    admin: { position: 'sidebar', readOnly: true, allowCreate: false, allowEdit: false, condition: (data) => Boolean(data?.id) },
  },
  {
    name: 'updatedBy',
    label: 'Alterado por',
    type: 'relationship',
    relationTo: 'users',
    admin: { position: 'sidebar', readOnly: true, allowCreate: false, allowEdit: false, condition: (data) => Boolean(data?.id) },
  },
  {
    name: 'updatedVia',
    label: 'Por onde',
    type: 'text',
    admin: { position: 'sidebar', readOnly: true, condition: (data) => Boolean(data?.id), description: 'admin, ou a chave de acesso (REST/MCP) usada.' },
  },
]

/** beforeChange: escreve sempre quem alterou, por cima do que vier no pedido (ninguém o escreve à mão). */
export const stampAuthor: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  const { user, via } = await who(req)
  data.updatedBy = user
  data.updatedVia = via
  data.createdBy = operation === 'create' ? user : ((originalDoc as { createdBy?: unknown } | undefined)?.createdBy ?? null)
  if (data.createdBy && typeof data.createdBy === 'object') data.createdBy = (data.createdBy as { id: unknown }).id
  return data
}

/** Coleções de conteúdo que guardam o autor (pedidos, CV e newsletter vêm do site, não de pessoas da equipa). */
export const AUDITED = ['pages', 'products', 'categories', 'news', 'catalogs', 'faqs', 'page-templates', 'jobs', 'code-blocks', 'brands', 'media', 'redirects']

export function withAudit<T extends { slug: string; fields: Field[]; hooks?: { beforeChange?: CollectionBeforeChangeHook[] } }>(c: T): T {
  if (!AUDITED.includes(c.slug)) return c
  return {
    ...c,
    fields: [...c.fields, ...auditFields],
    hooks: { ...c.hooks, beforeChange: [...(c.hooks?.beforeChange ?? []), stampAuthor] },
  }
}
