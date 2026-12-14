import type { Block } from 'payload'
import { blockCodeField } from '../lib/blockCodeField'
import { ContactForm } from './ContactForm'
import { ContactsOverview } from './ContactsOverview'
import { Cta } from './Cta'
import { CategorySlider } from './CategorySlider'
import { CodeBlock } from './CodeBlock'
import { Discover } from './Discover'
import { FaqList } from './FaqList'
import { FeaturedProducts } from './FeaturedProducts'
import { PageText } from './PageText'
import { TextImage } from './TextImage'
import { VideoBanner } from './VideoBanner'

/** Blocos disponíveis nas páginas. Os restantes (ver README) entram à medida que as páginas forem migradas. */
const baseBlocks: Block[] = [
  VideoBanner,
  CategorySlider,
  FeaturedProducts,
  Discover,
  Cta,
  TextImage,
  CodeBlock,
  PageText,
  ContactsOverview,
  ContactForm,
  FaqList,
]

/** Todos os blocos levam o separador "Código" (HTML/CSS/JS só daquele bloco naquela página). */
export const blocks: Block[] = baseBlocks.map((b) => ({ ...b, fields: [...b.fields, blockCodeField] }))
