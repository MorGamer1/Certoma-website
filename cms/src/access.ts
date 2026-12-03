import type { Access, FieldAccess } from 'payload'

type Role = 'admin' | 'editor'
type UserLike = { role?: Role } | null | undefined

export const isLoggedIn: Access = ({ req }) => Boolean(req.user)
export const isAdmin: Access = ({ req }) => (req.user as UserLike)?.role === 'admin'
export const isAdminField: FieldAccess = ({ req }) => (req.user as UserLike)?.role === 'admin'
export const anyone: Access = () => true

/** Publicado para toda a gente; rascunhos só para quem está autenticado. */
export const publishedOrLoggedIn: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}
