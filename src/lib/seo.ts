export interface SeoData {
  title: string
  description: string
  url: string
  image?: string
  type: 'website' | 'product'
  jsonLd: Record<string, unknown>[]
  noindex?: boolean
  siteName: string
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Pares de meta tags (nome → conteúdo), usados no servidor e no navegador */
export function metaEntries(seo: SeoData): { attr: 'name' | 'property'; key: string; content: string }[] {
  const list: { attr: 'name' | 'property'; key: string; content: string }[] = [
    { attr: 'name', key: 'description', content: seo.description },
    { attr: 'name', key: 'robots', content: seo.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large' },
    { attr: 'property', key: 'og:type', content: seo.type === 'product' ? 'product' : 'website' },
    { attr: 'property', key: 'og:site_name', content: seo.siteName },
    { attr: 'property', key: 'og:locale', content: 'pt_BR' },
    { attr: 'property', key: 'og:title', content: seo.title },
    { attr: 'property', key: 'og:description', content: seo.description },
    { attr: 'property', key: 'og:url', content: seo.url },
    { attr: 'name', key: 'twitter:card', content: seo.image ? 'summary_large_image' : 'summary' },
    { attr: 'name', key: 'twitter:title', content: seo.title },
    { attr: 'name', key: 'twitter:description', content: seo.description },
  ]
  if (seo.image) {
    list.push(
      { attr: 'property', key: 'og:image', content: seo.image },
      { attr: 'property', key: 'og:image:width', content: '1200' },
      { attr: 'property', key: 'og:image:height', content: '630' },
      { attr: 'property', key: 'og:image:alt', content: seo.title },
      { attr: 'name', key: 'twitter:image', content: seo.image },
    )
  }
  return list
}

/** JSON seguro para colocar dentro de <script> */
export function jsonLdString(data: Record<string, unknown>[]) {
  const payload = data.length === 1 ? data[0] : data
  return JSON.stringify(payload).replace(/</g, '\\u003c')
}

/** HTML do <head> gerado na pré-renderização */
export function headHtml(seo: SeoData) {
  const metas = metaEntries(seo)
    .map((m) => `<meta ${m.attr}="${m.key}" content="${escapeHtml(m.content)}" />`)
    .join('\n    ')
  const ld = seo.jsonLd.length
    ? `\n    <script type="application/ld+json" id="ld-json">${jsonLdString(seo.jsonLd)}</script>`
    : ''
  return `<title>${escapeHtml(seo.title)}</title>
    ${metas}
    <link rel="canonical" href="${escapeHtml(seo.url)}" />${ld}`
}

/** Atualiza o <head> no navegador quando a página muda */
export function applySeo(seo: SeoData) {
  if (typeof document === 'undefined') return
  document.title = seo.title
  const head = document.head
  const live = new Set<string>()
  for (const m of metaEntries(seo)) {
    const selector = `meta[${m.attr}="${m.key}"]`
    live.add(selector)
    let el = head.querySelector<HTMLMetaElement>(selector)
    if (!el) {
      el = document.createElement('meta')
      el.setAttribute(m.attr, m.key)
      head.appendChild(el)
    }
    el.setAttribute('content', m.content)
  }
  for (const key of ['og:image', 'og:image:width', 'og:image:height', 'og:image:alt']) {
    if (!seo.image) head.querySelector(`meta[property="${key}"]`)?.remove()
  }
  if (!seo.image) head.querySelector('meta[name="twitter:image"]')?.remove()

  let canonical = head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    head.appendChild(canonical)
  }
  canonical.href = seo.url

  let ld = head.querySelector<HTMLScriptElement>('#ld-json')
  if (seo.jsonLd.length) {
    if (!ld) {
      ld = document.createElement('script')
      ld.type = 'application/ld+json'
      ld.id = 'ld-json'
      head.appendChild(ld)
    }
    ld.textContent = jsonLdString(seo.jsonLd)
  } else {
    ld?.remove()
  }
}
