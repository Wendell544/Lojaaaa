/**
 * Catálogo da loja, já organizado para as páginas.
 *
 * Começa com o conteúdo da última publicação (o mesmo do HTML pré-renderizado) e, no navegador,
 * é atualizado com os dados mais recentes do Supabase. Os componentes usam `useCatalog()`.
 */
import { createContext, useContext, useSyncExternalStore } from 'react'
import initialContent from 'virtual:content'
import { buildCategories, buildProducts } from '../lib/catalog'
import { contentFromRows } from './rows'
import { fetchLiveRows, liveSource } from './live'
import type { Product, SiteContent } from './types'

export interface Highlight {
  product: Product
  title?: string
  text?: string
}

export type LiveStatus = 'off' | 'pending' | 'ready' | 'error'

export function buildCatalog(content: SiteContent, live: LiveStatus = 'off') {
  const products = buildProducts(content.products, content.order, content.categories)
  const categories = buildCategories(content.categories, products)
  const productBySlug = new Map(products.map((p) => [p.slug, p]))
  const featuredProducts = products.filter((p) => p.featured)
  const chosen = (content.home.highlights?.items ?? [])
    .map((item) => ({ ...item, product: productBySlug.get(item.product) }))
    .filter((item): item is Highlight => !!item.product)
  return {
    content,
    live,
    store: content.store,
    home: content.home,
    aboutPage: content.about,
    contactPage: content.contact,
    buildYear: content.year,
    products,
    categories,
    productBySlug,
    categoryBySlug: new Map(categories.map((c) => [c.slug, c])),
    newProducts: [...products].filter((p) => p.isNew).sort((a, b) => Date.parse(b.date ?? '') - Date.parse(a.date ?? '')),
    featuredProducts,
    homeHighlights: chosen.length ? chosen.slice(0, 6) : featuredProducts.slice(0, 3).map((product) => ({ product }) as Highlight),
  }
}

export type Catalog = ReturnType<typeof buildCatalog>

let current: Catalog = buildCatalog(initialContent, typeof window !== 'undefined' && liveSource() ? 'pending' : 'off')
const listeners = new Set<() => void>()

function emit(next: Catalog) {
  current = next
  for (const listener of listeners) listener()
}

export function getCatalog() {
  return current
}

export function setContent(content: SiteContent, live: LiveStatus = 'ready') {
  emit(buildCatalog(content, live))
}

/** Busca os dados mais recentes (uma vez por carregamento do site) */
let started = false
export async function refreshCatalog() {
  if (started || typeof window === 'undefined' || !liveSource()) return
  started = true
  try {
    const rows = await fetchLiveRows()
    const content = rows ? contentFromRows(rows, current.buildYear) : null
    emit(content ? buildCatalog(content, 'ready') : { ...current, live: 'ready' })
  } catch (error) {
    console.warn('[loja] Não foi possível atualizar os dados agora; mostrando a última publicação.', error)
    emit({ ...current, live: 'error' })
  }
}

/** Permite mostrar um catálogo diferente (ex.: pré-visualização no painel) */
const CatalogContext = createContext<Catalog | null>(null)
export const CatalogProvider = CatalogContext.Provider

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useCatalog(): Catalog {
  const override = useContext(CatalogContext)
  const global = useSyncExternalStore(subscribe, getCatalog, getCatalog)
  return override ?? global
}
