const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatPrice(value: number) {
  return currency.format(value)
}

/** Remove acentos e deixa em minúsculas: "Sérum Vitamina" → "serum vitamina" */
export function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function discountPercent(price: number, salePrice?: number | null) {
  if (!salePrice || salePrice >= price) return 0
  return Math.round((1 - salePrice / price) * 100)
}

const SITE_URL = __SITE_URL__.replace(/\/+$/, '')
const ORIGIN = new URL(SITE_URL).origin

/** URL absoluta de uma ROTA do site, ex.: pageUrl('/produto/batom') */
export function pageUrl(path = '/') {
  if (/^https?:\/\//.test(path)) return path
  const clean = path.startsWith('/') ? path : `/${path}`
  return clean === '/' ? `${SITE_URL}/` : `${SITE_URL}${clean}`
}

/** URL absoluta de um ARQUIVO que já inclui o "base" do Vite, ex.: assetUrl('/loja/img/foto.webp') */
export function assetUrl(path?: string) {
  if (!path) return undefined
  if (/^https?:\/\//.test(path)) return path
  return `${ORIGIN}${path.startsWith('/') ? path : `/${path}`}`
}

/** Tira a formatação Markdown para usar o texto em descrições de SEO */
export function plainText(markdown?: string) {
  return (markdown ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#~]+/g, '')
    .replace(/^\s*[-+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}
