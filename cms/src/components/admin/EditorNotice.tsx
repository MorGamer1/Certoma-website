/** Aviso no editor de páginas: partes do desenho (Penpot: "Editar página — Início") que ainda não funcionam. */
import React from 'react'
import { Aviso } from './Aviso'

export const EditorNotice: React.FC = () => (
  <Aviso title="Por implementar no editor:">
    pré-visualização da página ao lado dos blocos, modelos de página e negrito/itálico dentro do título dos banners (para já
    continua o campo “Parte a negrito”).
  </Aviso>
)

export default EditorNotice
