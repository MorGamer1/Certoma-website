'use client'
/** Mostra o conteúdo só na lista da coleção (o Payload também põe a "Description" no topo dos documentos). */
import { usePathname } from 'next/navigation'
import React from 'react'

export const OnlyList: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const p = (usePathname() ?? '').replace(/\/$/, '')
  return /\/collections\/[^/]+$/.test(p) ? <>{children}</> : null
}
