import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { App } from './App'
import { SeoContext } from './components/Seo'
import { SUPABASE_ANON_KEY, SUPABASE_BUCKET, SUPABASE_URL, supabaseConfigured } from './config'
import { getCatalog } from './data/catalog'
import { DEMO_STORAGE_KEY } from './data/live'
import { storagePathsIn } from './data/storage'
import { contentVersion, VERSION_QUERIES } from './data/version'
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

/**
 * Dados do script embutido no <head> (scripts/prerender.mjs), que confere logo ao abrir se os
 * dados publicados ainda são os atuais do Supabase.
 */
export function liveCheck() {
  if (!supabaseConfigured()) return { mode: 'demo' as const, storageKey: DEMO_STORAGE_KEY }
  return {
    mode: 'supabase' as const,
    url: SUPABASE_URL.trim().replace(/\/+$/, ''),
    key: SUPABASE_ANON_KEY.trim(),
    version: getCatalog().content.version ?? '',
    queries: [...VERSION_QUERIES],
    /** código-fonte de contentVersion (a mesma conta feita no build) */
    versionSource: contentVersion.toString(),
  }
}

/** Fotos do Supabase Storage usadas por esta publicação (o painel não as apaga na limpeza) */
export function publishedStoragePaths() {
  return [...storagePathsIn(getCatalog().content, SUPABASE_BUCKET)].sort()
}

export { contentVersion }
export const basePath = import.meta.env.BASE_URL
export const siteUrl = __SITE_URL__
