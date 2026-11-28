import type { StoreSettings } from '../data/types'
import { onlyDigits } from './whatsapp'

/** (11) 99999-9999 a partir de "5511999999999" */
export function formatPhone(digits: string) {
  const d = onlyDigits(digits).replace(/^55(?=\d{10,11}$)/, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return digits
}

export function addressLines(store: StoreSettings) {
  const a = store.address ?? {}
  const cityLine = [a.city, a.state].filter(Boolean).join(' — ')
  return [a.street, a.district, [cityLine, a.zip].filter(Boolean).join(', ')].filter(Boolean) as string[]
}
