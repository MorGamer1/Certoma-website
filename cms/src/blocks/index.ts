import type { Block } from 'payload'
import { Cta } from './Cta'
import { CategorySlider } from './CategorySlider'
import { CodeBlock } from './CodeBlock'
import { Discover } from './Discover'
import { FeaturedProducts } from './FeaturedProducts'
import { TextImage } from './TextImage'
import { VideoBanner } from './VideoBanner'

/** Blocos disponíveis nas páginas. Os restantes (ver README) entram à medida que as páginas forem migradas. */
export const blocks: Block[] = [VideoBanner, CategorySlider, FeaturedProducts, Discover, Cta, TextImage, CodeBlock]
