/**
 * Formato das tabelas do Supabase (e do modo demonstração) e a conversão para o formato do site.
 * Usado no build (pré-renderização), no site (atualização em tempo real) e no painel.
 */
import type {
  AboutContent,
  ContactContent,
  HomeContent,
  ImageAsset,
  Photo,
  RawCategory,
  RawProduct,
  SiteContent,
  StoreSettings,
  VariantGroup,
} from './types'
import { contentVersion } from './version'

export interface ProductRow {
  id: string
  slug: string
  name: string
  category: string | null
  subcategory: string
  price: number | string
  sale_price: number | string | null
  short: string
  description: string
  description_html: string
  how_to_use: string
  how_to_use_html: string
  ingredients: string
  ingredients_html: string
  images: Photo[]
  variants: VariantGroup[]
  stock: 'available' | 'soldout'
  is_new: boolean
  featured: boolean
  hidden: boolean
  position: number
  sku: string
  seo_title: string
  seo_description: string
  share_image: string | null
  created_at?: string
  updated_at?: string
  updated_by?: string | null
}

export interface CategoryRow {
  slug: string
  name: string
  description: string
  image: ImageAsset | null
  subcategories: string[]
  hidden: boolean
  position: number
  share_image: string | null
  updated_at?: string
  updated_by?: string | null
}

export type SettingKey = 'loja' | 'home' | 'sobre' | 'contato'

export interface SettingRow {
  key: SettingKey
  value: Record<string, unknown>
  updated_at?: string
  updated_by?: string | null
}

export interface ContentRows {
  settings: SettingRow[]
  categories: CategoryRow[]
  products: ProductRow[]
}

const num = (v: number | string | null | undefined) => (v === null || v === undefined || v === '' ? null : Number(v))

export function productFromRow(r: ProductRow): RawProduct {
  return {
    slug: r.slug,
    name: r.name,
    category: r.category ?? '',
    subcategory: r.subcategory || undefined,
    price: num(r.price) ?? 0,
    salePrice: num(r.sale_price),
    short: r.short || undefined,
    description: r.description || undefined,
    descriptionHtml: r.description_html || undefined,
    howToUse: r.how_to_use || undefined,
    howToUseHtml: r.how_to_use_html || undefined,
    ingredients: r.ingredients || undefined,
    ingredientsHtml: r.ingredients_html || undefined,
    images: Array.isArray(r.images) ? r.images : [],
    variants: Array.isArray(r.variants) ? r.variants : [],
    stock: r.stock === 'soldout' ? 'soldout' : 'available',
    isNew: !!r.is_new,
    featured: !!r.featured,
    hidden: !!r.hidden,
    date: r.created_at,
    sku: r.sku || undefined,
    seoTitle: r.seo_title || undefined,
    seoDescription: r.seo_description || undefined,
    shareImage: r.share_image || undefined,
  }
}

export function categoryFromRow(r: CategoryRow): RawCategory {
  return {
    slug: r.slug,
    name: r.name,
    description: r.description || undefined,
    image: r.image ?? null,
    subcategories: (r.subcategories ?? []).filter(Boolean).map((name) => ({ name })),
    hidden: !!r.hidden,
    shareImage: r.share_image || undefined,
  }
}

const EMPTY_HOME: HomeContent = { hero: { title: '' } }

/** Versão (impressão digital) das linhas — igual à calculada pelo site ao abrir */
export const rowsVersion = (rows: ContentRows) => contentVersion(rows.settings, rows.categories, rows.products)

/** Monta o conteúdo do site a partir das linhas. Retorna null se a loja ainda não foi configurada. */
export function contentFromRows(rows: ContentRows, year = new Date().getFullYear()): SiteContent | null {
  const setting = (key: SettingKey) => rows.settings.find((s) => s.key === key)?.value
  const store = setting('loja') as unknown as StoreSettings | undefined
  if (!store?.name) return null
  const products = [...rows.products].sort((a, b) => a.position - b.position || (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  return {
    store,
    home: (setting('home') as unknown as HomeContent) ?? EMPTY_HOME,
    about: (setting('sobre') as unknown as AboutContent) ?? { title: 'Sobre' },
    contact: (setting('contato') as unknown as ContactContent) ?? { title: 'Contato' },
    categories: [...rows.categories].sort((a, b) => a.position - b.position).map(categoryFromRow),
    products: products.map(productFromRow),
    order: products.map((p) => p.slug),
    year,
    version: rowsVersion(rows),
  }
}

/**
 * Conteúdo "vazio": a loja ainda não foi configurada no painel, ou o Supabase não respondeu no build.
 * O site mostra "carregando" / "loja em preparação" — nunca os produtos de exemplo.
 */
export function placeholderContent(year = new Date().getFullYear(), version = ''): SiteContent {
  return {
    store: { name: '', whatsapp: '' },
    home: EMPTY_HOME,
    about: { title: 'Sobre' },
    contact: { title: 'Contato' },
    categories: [],
    products: [],
    order: [],
    year,
    version,
    placeholder: true,
  }
}

/** Converte o conteúdo de exemplo (pasta /content) em linhas, para o modo demonstração e a importação */
export function rowsFromContent(content: SiteContent, absolutize: (url: string) => string = (u) => u): ContentRows {
  const fixImage = (img?: ImageAsset | null): ImageAsset | null =>
    img
      ? {
          ...img,
          src: absolutize(img.src),
          srcSet: img.srcSet
            .split(',')
            .map((part) => part.trim())
            .filter(Boolean)
            .map((part) => {
              const [url, w] = part.split(/\s+/)
              return `${absolutize(url)} ${w}`
            })
            .join(', '),
        }
      : null
  const deep = <T>(value: T): T => {
    if (Array.isArray(value)) return value.map(deep) as T
    if (value && typeof value === 'object') {
      const obj = value as Record<string, unknown>
      if (typeof obj.src === 'string' && typeof obj.srcSet === 'string' && typeof obj.width === 'number') return fixImage(obj as unknown as ImageAsset) as T
      return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, deep(v)])) as T
    }
    return value
  }
  const position = new Map(content.order.map((slug, i) => [slug, i]))
  const now = Date.now()
  const products: ProductRow[] = content.products.map((p, i) => ({
    id: `demo-${p.slug}`,
    slug: p.slug,
    name: p.name,
    category: p.category || null,
    subcategory: p.subcategory ?? '',
    price: p.price,
    sale_price: p.salePrice ?? null,
    short: p.short ?? '',
    description: p.description ?? '',
    description_html: p.descriptionHtml ?? '',
    how_to_use: p.howToUse ?? '',
    how_to_use_html: p.howToUseHtml ?? '',
    ingredients: p.ingredients ?? '',
    ingredients_html: p.ingredientsHtml ?? '',
    images: deep(p.images ?? []),
    variants: p.variants ?? [],
    stock: p.stock ?? 'available',
    is_new: !!p.isNew,
    featured: !!p.featured,
    hidden: !!p.hidden,
    position: position.get(p.slug) ?? content.order.length + i,
    sku: p.sku ?? '',
    seo_title: p.seoTitle ?? '',
    seo_description: p.seoDescription ?? '',
    share_image: p.shareImage ? absolutize(p.shareImage) : null,
    created_at: p.date ?? new Date(now - i * 86_400_000).toISOString(),
  }))
  const categories: CategoryRow[] = content.categories.map((c, i) => ({
    slug: c.slug,
    name: c.name,
    description: c.description ?? '',
    image: fixImage(c.image),
    subcategories: (c.subcategories ?? []).map((s) => s.name),
    hidden: !!c.hidden,
    position: i,
    share_image: c.shareImage ? absolutize(c.shareImage) : null,
  }))
  const store = deep(content.store)
  if (store.shareImage) store.shareImage = absolutize(store.shareImage)
  const settings: SettingRow[] = [
    { key: 'loja', value: store as unknown as Record<string, unknown> },
    { key: 'home', value: deep(content.home) as unknown as Record<string, unknown> },
    { key: 'sobre', value: deep(content.about) as unknown as Record<string, unknown> },
    { key: 'contato', value: content.contact as unknown as Record<string, unknown> },
  ]
  return { settings, categories, products }
}
