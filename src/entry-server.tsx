import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { App } from './App'
import { SeoContext } from './components/Seo'
import { getCatalog } from './data/catalog'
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
  const { categories, products } = getCatalog()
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

/** Datas dos produtos para o sitemap */
export function productDates() {
  return Object.fromEntries(getCatalog().products.map((p) => [p.slug, p.date ?? '']))
}

export const basePath = import.meta.env.BASE_URL
export const siteUrl = __SITE_URL__
