import type { Category, Product, RawCategory, RawProduct } from '../data/types'
import { normalize } from './format'

export type SortKey = 'relevancia' | 'novidades' | 'menor-preco' | 'maior-preco' | 'az'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'relevancia', label: 'Destaques da loja' },
  { value: 'novidades', label: 'Mais recentes' },
  { value: 'menor-preco', label: 'Menor preço' },
  { value: 'maior-preco', label: 'Maior preço' },
  { value: 'az', label: 'Nome (A–Z)' },
]

export interface PriceRange {
  id: string
  label: string
  min: number
  max: number
}

export const PRICE_RANGES: PriceRange[] = [
  { id: 'ate-50', label: 'Até R$ 50', min: 0, max: 50 },
  { id: '50-100', label: 'R$ 50 a R$ 100', min: 50, max: 100 },
  { id: '100-200', label: 'R$ 100 a R$ 200', min: 100, max: 200 },
  { id: 'acima-200', label: 'Acima de R$ 200', min: 200, max: Number.POSITIVE_INFINITY },
]

/** Preço que o cliente paga (promocional, se houver) */
export function finalPrice(p: Pick<Product, 'price' | 'salePrice'>) {
  return p.salePrice && p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price
}

const time = (date?: string) => {
  const t = date ? Date.parse(date) : NaN
  return Number.isNaN(t) ? 0 : t
}

/**
 * Organiza os produtos para o site:
 * - remove os ocultos;
 * - aplica a ordem arrastada no painel ("Ordem de exibição");
 * - os que não estão na lista vêm depois, dos mais novos para os mais antigos.
 */
export function buildProducts(raw: RawProduct[], order: string[], categories: RawCategory[]): Product[] {
  const names = new Map(categories.map((c) => [c.slug, c.name]))
  const visible = raw.filter((p) => !p.hidden && p.name)
  const ranked = new Map(order.filter(Boolean).map((slug, index) => [slug, index]))
  const unlisted = visible
    .filter((p) => !ranked.has(p.slug))
    .sort((a, b) => time(b.date) - time(a.date) || a.name.localeCompare(b.name, 'pt-BR'))
  const unlistedRank = new Map(unlisted.map((p, i) => [p.slug, ranked.size + i]))

  return visible
    .map((p): Product => {
      const categoryName = names.get(p.category) ?? ''
      const images = (p.images ?? [])
        .filter((img) => img?.src)
        .map((img, i) => ({ image: img.src!, alt: img.alt?.trim() || `${p.name}${i ? ` — foto ${i + 1}` : ''}` }))
      return {
        ...p,
        price: Number(p.price) || 0,
        salePrice: p.salePrice ? Number(p.salePrice) : null,
        images,
        variants: (p.variants ?? []).filter((g) => g?.name && g.options?.length),
        categoryName,
        available: p.stock !== 'soldout',
        position: ranked.get(p.slug) ?? unlistedRank.get(p.slug) ?? 0,
        searchText: normalize([p.name, categoryName, p.subcategory, p.short].filter(Boolean).join(' ')),
      }
    })
    .sort((a, b) => a.position - b.position)
}

export function buildCategories(raw: RawCategory[], products: Product[]): Category[] {
  return raw
    .filter((c) => !c.hidden && c.slug && c.name)
    .map((c) => ({
      ...c,
      subcategories: (c.subcategories ?? []).map((s) => s?.name).filter(Boolean),
      count: products.filter((p) => p.category === c.slug).length,
    }))
}

export function sortProducts(list: Product[], sort: SortKey): Product[] {
  const copy = [...list]
  switch (sort) {
    case 'novidades':
      return copy.sort((a, b) => time(b.date) - time(a.date))
    case 'menor-preco':
      return copy.sort((a, b) => finalPrice(a) - finalPrice(b))
    case 'maior-preco':
      return copy.sort((a, b) => finalPrice(b) - finalPrice(a))
    case 'az':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    default:
      // disponíveis primeiro, mantendo a ordem do painel
      return copy.sort((a, b) => Number(b.available) - Number(a.available) || a.position - b.position)
  }
}

export interface ProductFilters {
  subcategory?: string
  priceRange?: string
}

export function filterProducts(list: Product[], filters: ProductFilters): Product[] {
  const range = PRICE_RANGES.find((r) => r.id === filters.priceRange)
  const sub = filters.subcategory ? normalize(filters.subcategory) : ''
  return list.filter((p) => {
    if (sub && normalize(p.subcategory ?? '') !== sub) return false
    if (range) {
      const price = finalPrice(p)
      if (price < range.min || price >= range.max) return false
    }
    return true
  })
}

/** Busca por nome e categoria, sem diferenciar acentos. Resultados mais relevantes primeiro. */
export function searchProducts(list: Product[], query: string): Product[] {
  const terms = normalize(query).split(' ').filter(Boolean)
  if (!terms.length) return []
  return list
    .filter((p) => terms.every((t) => p.searchText.includes(t)))
    .map((p) => {
      const name = normalize(p.name)
      let score = 0
      if (name.startsWith(terms[0])) score += 3
      if (terms.every((t) => name.includes(t))) score += 2
      if (p.available) score += 1
      return { p, score }
    })
    .sort((a, b) => b.score - a.score || a.p.position - b.p.position)
    .map(({ p }) => p)
}

export function relatedProducts(list: Product[], product: Product, limit = 4): Product[] {
  const same = list.filter((p) => p.slug !== product.slug && p.category === product.category)
  const sameSub = same.filter((p) => p.subcategory && p.subcategory === product.subcategory)
  const rest = same.filter((p) => !sameSub.includes(p))
  const others = list.filter((p) => p.slug !== product.slug && p.category !== product.category && p.featured)
  return [...sameSub, ...rest, ...others].filter((p) => p.available).slice(0, limit)
}
