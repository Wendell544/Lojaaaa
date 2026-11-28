/**
 * Ponto único de acesso ao conteúdo da loja já organizado.
 * Os dados vêm de /content (editados pelo painel) através do módulo virtual:content.
 */
import content from 'virtual:content'
import { buildCategories, buildProducts } from '../lib/catalog'

export const store = content.store
export const home = content.home
export const aboutPage = content.about
export const contactPage = content.contact
export const buildYear = content.year

export const products = buildProducts(content.products, content.order, content.categories)
export const categories = buildCategories(content.categories, products)

export const productBySlug = new Map(products.map((p) => [p.slug, p]))
export const categoryBySlug = new Map(categories.map((c) => [c.slug, c]))

export const newProducts = [...products]
  .filter((p) => p.isNew)
  .sort((a, b) => Date.parse(b.date ?? '') - Date.parse(a.date ?? ''))

export const featuredProducts = products.filter((p) => p.featured)

/** Produtos escolhidos para a seção "Destaques" da página inicial (3 a 6) */
export const homeHighlights = (() => {
  const chosen = (home.highlights?.items ?? [])
    .map((item) => ({ ...item, product: productBySlug.get(item.product) }))
    .filter((item) => item.product)
  if (chosen.length) return chosen.slice(0, 6) as { product: NonNullable<(typeof chosen)[number]['product']>; title?: string; text?: string }[]
  return featuredProducts.slice(0, 3).map((product) => ({ product, title: undefined, text: undefined }))
})()
