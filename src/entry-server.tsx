import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { App } from './App'
import { SeoContext } from './components/Seo'
import { categories, products, store } from './data/catalog'
import { headHtml, type SeoData } from './lib/seo'

/** Gera o HTML de uma rota (usado por scripts/prerender.mjs) */
export function render(url: string, basename: string) {
  const collector: { current?: SeoData } = {}
  const html = renderToString(
    <StrictMode>
      <SeoContext.Provider value={collector}>
        <StaticRouter location={`${basename.replace(/\/$/, '')}${url}`} basename={basename.replace(/\/$/, '') || '/'}>
          <App />
        </StaticRouter>
      </SeoContext.Provider>
    </StrictMode>,
  )
  return { html, head: collector.current ? headHtml(collector.current) : '', seo: collector.current }
}

/** Todas as rotas que viram arquivos HTML no build */
export function routes() {
  return [
    '/',
    '/novidades',
    '/categorias',
    '/destaques',
    '/sobre',
    '/contato',
    '/busca',
    ...categories.map((c) => `/categoria/${c.slug}`),
    ...products.map((p) => `/produto/${p.slug}`),
  ]
}

export const meta = {
  storeName: store.name,
  products: products.map((p) => ({ slug: p.slug, date: p.date, available: p.available, featured: p.featured, isNew: p.isNew })),
}

export const basePath = import.meta.env.BASE_URL
export const siteUrl = __SITE_URL__
