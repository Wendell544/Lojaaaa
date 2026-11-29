/**
 * Catálogo da loja, já organizado para as páginas.
 *
 * Começa com o conteúdo da última publicação (o mesmo do HTML pré-renderizado) e, no navegador,
 * confere os dados mais recentes do Supabase (ver `refreshCatalog`). Os componentes usam `useCatalog()`.
 */
import { createContext, useContext, useSyncExternalStore } from 'react'
import initialContent from 'virtual:content'
import { buildCategories, buildProducts } from '../lib/catalog'
import { contentFromRows, placeholderContent, rowsVersion } from './rows'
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

/** Funções criadas pelo script do <head> (scripts/prerender.mjs) */
type LojaWindow = Window & {
  /** versão atual dos dados no Supabase (null se não conseguiu consultar) */
  __lojaVersao?: Promise<string | null>
  /** mostra a página, que fica escondida até os dados certos estarem na tela */
  __lojaMostrar?: () => void
}

const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => done()))

/**
 * Espera as fotos que aparecem na tela terminarem de carregar (no máximo `timeout` ms):
 * assim a página já aparece com as fotos novas (ex.: banner trocado no painel), sem "piscar".
 */
async function visibleImagesReady(timeout = 1500) {
  const height = window.innerHeight
  const pending = [...document.querySelectorAll<HTMLImageElement>('#root img')].filter((img) => {
    if (img.complete && img.naturalWidth > 0) return false
    const box = img.getBoundingClientRect()
    return box.width > 0 && box.bottom > 0 && box.top < height
  })
  if (!pending.length) return
  const loaded = Promise.all(pending.map((img) => img.decode().catch(() => undefined)))
  await Promise.race([loaded, new Promise((done) => setTimeout(done, timeout))])
}

/** Mostra a página (escondida pelo script do <head>) depois que a tela já tem os dados e as fotos certas */
async function reveal() {
  const show = (window as LojaWindow).__lojaMostrar
  if (!show) return
  await nextFrame()
  await nextFrame()
  if (document.documentElement.classList.contains('carregando-dados')) await visibleImagesReady()
  show()
}

/**
 * Confere os dados mais recentes (uma vez por carregamento do site).
 *
 * O script do <head> já perguntou ao Supabase a versão atual dos dados. Se for a mesma da
 * publicação, a página aparece na hora, sem baixar mais nada. Se algo mudou no painel depois da
 * publicação, a página continua escondida até os dados novos estarem na tela — assim o visitante
 * nunca vê a versão antiga (nem fotos de exemplo) trocando pela nova.
 */
let started = false
export async function refreshCatalog() {
  if (started || typeof window === 'undefined') return
  started = true
  if (!liveSource()) return void reveal()
  try {
    const checked = await (window as LojaWindow).__lojaVersao
    if (checked && checked === current.content.version) {
      emit({ ...current, live: 'ready' })
      return
    }
    const rows = await fetchLiveRows()
    if (!rows) {
      emit({ ...current, live: 'ready' })
      return
    }
    const content = contentFromRows(rows, current.buildYear) ?? placeholderContent(current.buildYear, rowsVersion(rows))
    emit(buildCatalog(content, 'ready'))
  } catch (error) {
    console.warn('[loja] Não foi possível buscar os dados atualizados agora; mostrando a última publicação.', error)
    emit({ ...current, live: 'error' })
  } finally {
    void reveal()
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
