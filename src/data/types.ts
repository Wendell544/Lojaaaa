/**
 * Tipos do conteúdo da loja.
 *
 * Os arquivos de /content são lidos no build pelo plugin `scripts/content-plugin.ts`, que:
 *  - troca cada caminho de foto ("/uploads/...") por um `ImageAsset` (WebP em vários tamanhos);
 *  - converte os campos em Markdown em HTML (`descriptionHtml`, `howToUseHtml`...).
 */

export interface ImageAsset {
  /** URL do tamanho padrão */
  src: string
  /** "url 480w, url 960w, ..." (vazio no modo de desenvolvimento) */
  srcSet: string
  width: number
  height: number
  /** cor predominante, usada como fundo enquanto a foto carrega */
  color: string
}

export interface Photo {
  src: ImageAsset | null
  alt?: string
}

export interface VariantOption {
  label: string
  color?: string
  price?: number | null
  soldOut?: boolean
}

export interface VariantGroup {
  name: string
  options: VariantOption[]
}

export interface RawProduct {
  slug: string
  name: string
  category: string
  subcategory?: string
  price: number
  salePrice?: number | null
  short?: string
  description?: string
  descriptionHtml?: string
  howToUse?: string
  howToUseHtml?: string
  ingredients?: string
  ingredientsHtml?: string
  images?: Photo[]
  variants?: VariantGroup[]
  stock?: 'available' | 'soldout'
  isNew?: boolean
  featured?: boolean
  hidden?: boolean
  date?: string
  sku?: string
  seoTitle?: string
  seoDescription?: string
  /** caminho da imagem de compartilhamento (gerada no build) */
  shareImage?: string
}

export interface RawCategory {
  slug: string
  name: string
  description?: string
  image?: ImageAsset | null
  subcategories?: { name: string }[]
  hidden?: boolean
  shareImage?: string
}

export interface StoreSettings {
  name: string
  tagline?: string
  logo?: ImageAsset | null
  whatsapp: string
  whatsappMessage?: string
  whatsappSoldOutMessage?: string
  whatsappGeneralMessage?: string
  email?: string
  phone?: string
  address?: { street?: string; district?: string; city?: string; state?: string; zip?: string }
  mapQuery?: string
  hours?: { days: string; time: string }[]
  social?: {
    instagram?: string
    instagramHandle?: string
    tiktok?: string
    facebook?: string
    pinterest?: string
    youtube?: string
  }
  footer?: { about?: string; note?: string; copyright?: string }
  seo?: { title?: string; description?: string; image?: ImageAsset | null }
  formEndpoint?: string
  shareImage?: string
}

export type BrandIcon = 'coelho' | 'lupa' | 'diamante' | 'folha' | 'coracao' | 'gota' | 'estrela' | 'presente'

export interface HomeContent {
  hero: {
    eyebrow?: string
    title: string
    subtitle?: string
    ctaLabel?: string
    ctaLink?: string
    image?: ImageAsset | null
    imageMobile?: ImageAsset | null
    imageAlt?: string
    video?: string
    /** "escuro" (padrão) para fotos claras, "claro" para fotos escuras */
    textColor?: 'escuro' | 'claro'
  }
  newArrivals?: { title?: string; subtitle?: string }
  categories?: { title?: string; subtitle?: string }
  highlights?: {
    title?: string
    subtitle?: string
    items?: { product: string; title?: string; text?: string }[]
  }
  brand?: {
    quote?: string
    values?: { icon?: BrandIcon; title: string; text?: string }[]
  }
  testimonials?: {
    title?: string
    items?: { name: string; city?: string; text: string }[]
  }
  instagram?: {
    title?: string
    subtitle?: string
    images?: { image: ImageAsset | null; alt?: string; link?: string }[]
  }
}

export interface AboutContent {
  eyebrow?: string
  title: string
  intro?: string
  image?: ImageAsset | null
  imageAlt?: string
  body?: string
  bodyHtml?: string
  signature?: string
}

export interface ContactContent {
  eyebrow?: string
  title: string
  intro?: string
  formTitle?: string
  successMessage?: string
  showMap?: boolean
}

export interface SiteContent {
  store: StoreSettings
  home: HomeContent
  about: AboutContent
  contact: ContactContent
  categories: RawCategory[]
  products: RawProduct[]
  order: string[]
  /** ano do build (rodapé) */
  year: number
  /** "impressão digital" dos dados do Supabase usados na publicação (ver src/data/version.ts) */
  version?: string
  /**
   * A publicação não tem os dados da loja (Supabase vazio ou fora do ar no momento do build):
   * o site busca tudo ao abrir — nunca mostra conteúdo de exemplo no lugar.
   */
  placeholder?: boolean
}

/* ---------- formatos já organizados para as páginas ---------- */

export interface Product extends Omit<RawProduct, 'images' | 'variants'> {
  images: { image: ImageAsset; alt: string }[]
  variants: VariantGroup[]
  categoryName: string
  available: boolean
  /** posição na ordem definida no painel */
  position: number
  /** texto normalizado para a busca */
  searchText: string
}

export interface Category extends Omit<RawCategory, 'subcategories'> {
  subcategories: string[]
  count: number
}
