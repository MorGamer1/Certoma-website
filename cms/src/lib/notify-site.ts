/**
 * Avisa o gerador do site (container certoma-site) de que algo foi guardado, publicado ou apagado no CMS,
 * para o site ser atualizado logo (em poucos segundos) em vez de esperar pela verificação periódica.
 *
 * - Só corre se SITE_BUILDER_URL estiver definido (no Docker: http://site:8081). Em local não faz nada.
 * - Não faz esperar quem está a editar: o pedido vai em segundo plano e um erro só fica no log.
 * - Se o aviso se perder (site em baixo, rede), a verificação periódica do site apanha a alteração na mesma.
 */
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, GlobalAfterChangeHook, GlobalConfig } from 'payload'

const URL_BASE = (process.env.SITE_BUILDER_URL || '').replace(/\/+$/, '')

function ping(): void {
  if (!URL_BASE) return
  fetch(`${URL_BASE}/__build/notify`, { signal: AbortSignal.timeout(3000) }).catch((err) => {
    console.warn(`[cms] aviso ao site falhou (${err?.message || err}); o site atualiza na próxima verificação.`)
  })
}

const afterChange: CollectionAfterChangeHook = ({ doc }) => { ping(); return doc }
const afterDelete: CollectionAfterDeleteHook = ({ doc }) => { ping(); return doc }
const globalAfterChange: GlobalAfterChangeHook = ({ doc }) => { ping(); return doc }

/** Coleções e globais que aparecem no site (as mesmas que o gerador vigia em docker/site-builder.mjs). */
export const SITE_COLLECTIONS = new Set(['pages', 'products', 'categories', 'news', 'catalogs', 'jobs', 'code-blocks', 'media', 'redirects', 'faqs'])

export function withSiteNotify(c: CollectionConfig): CollectionConfig {
  if (!SITE_COLLECTIONS.has(c.slug)) return c
  return {
    ...c,
    hooks: {
      ...c.hooks,
      afterChange: [...(c.hooks?.afterChange || []), afterChange],
      afterDelete: [...(c.hooks?.afterDelete || []), afterDelete],
    },
  }
}

export function withSiteNotifyGlobal(g: GlobalConfig): GlobalConfig {
  return { ...g, hooks: { ...g.hooks, afterChange: [...(g.hooks?.afterChange || []), globalAfterChange] } }
}
