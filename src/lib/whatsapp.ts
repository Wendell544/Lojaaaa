import { formatPrice } from './format'

export interface WhatsAppProductInfo {
  name: string
  price: number
  /** ex.: { Cor: 'Rosé', Tamanho: '30 ml' } */
  selection?: Record<string, string>
  link?: string
}

export function onlyDigits(phone: string) {
  return (phone ?? '').replace(/\D/g, '')
}

export function describeSelection(selection?: Record<string, string>) {
  const parts = Object.entries(selection ?? {})
    .filter(([, value]) => value)
    .map(([group, value]) => `${group}: ${value}`)
  return parts.length ? ` (${parts.join(', ')})` : ''
}

/**
 * Preenche o modelo de mensagem do painel.
 * Variáveis: {produto} {variacao} {preco} {link} {loja}
 */
export function fillTemplate(template: string, info: WhatsAppProductInfo, storeName = '') {
  const values: Record<string, string> = {
    produto: info.name,
    variacao: describeSelection(info.selection),
    preco: formatPrice(info.price),
    link: info.link ?? '',
    loja: storeName,
  }
  return template
    .replace(/\{(produto|variacao|preco|link|loja)\}/g, (_, key: string) => values[key] ?? '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([.,!?])/g, '$1')
    .trim()
}

export function whatsappUrl(phone: string, message: string) {
  const digits = onlyDigits(phone)
  const text = encodeURIComponent(message)
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`
}
