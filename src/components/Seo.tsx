import { createContext, useContext, useEffect, useMemo } from 'react'
import { useCatalog } from '../data/catalog'
import { assetUrl, pageUrl } from '../lib/format'
import { applySeo, type SeoData } from '../lib/seo'

/** Na pré-renderização, guarda os dados de SEO da página para escrever no <head> */
export const SeoContext = createContext<{ current?: SeoData } | null>(null)

interface SeoProps {
  /** título da página (o nome da loja é adicionado automaticamente) */
  title?: string
  description?: string
  /** rota da página, ex.: "/produto/batom" */
  path: string
  /** imagem de compartilhamento (caminho gerado no build) */
  image?: string
  type?: 'website' | 'product'
  jsonLd?: Record<string, unknown>[]
  noindex?: boolean
}

export function Seo({ title, description, path, image, type = 'website', jsonLd = [], noindex }: SeoProps) {
  const { store, home } = useCatalog()
  const collector = useContext(SeoContext)
  const data = useMemo<SeoData>(
    () => ({
      // (sem nome: loja ainda não configurada no painel)
      title: title ? (store.name ? `${title} · ${store.name}` : title) : store.seo?.title || store.name || 'Loja',
      description: (description || store.seo?.description || store.tagline || store.name).replace(/\s+/g, ' ').trim().slice(0, 300),
      url: pageUrl(path),
      image: assetUrl(image || store.shareImage || home.hero?.image?.src),
      type,
      jsonLd,
      noindex,
      siteName: store.name,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [store, home, title, description, path, image, type, JSON.stringify(jsonLd), noindex],
  )
  if (collector) collector.current = data
  useEffect(() => applySeo(data), [data])
  return null
}
