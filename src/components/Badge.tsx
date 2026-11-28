import type { ReactNode } from 'react'
import { cx } from '../lib/cx'

const STYLES = {
  light: 'bg-ivory/95 text-ink',
  dark: 'bg-ink text-ivory',
  muted: 'bg-ivory/90 text-stone-ink',
} as const

/** Selo curto em caixa alta ("Novo", "Esgotado", "−20%") */
export function Badge({ children, tone = 'light' }: { children: ReactNode; tone?: keyof typeof STYLES }) {
  return <span className={cx('eyebrow inline-block rounded-[2px] px-2.5 py-1.5 leading-none', STYLES[tone])}>{children}</span>
}
