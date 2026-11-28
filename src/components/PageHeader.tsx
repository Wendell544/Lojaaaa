import type { ReactNode } from 'react'
import { Breadcrumbs, type Crumb } from './Breadcrumbs'

/** Cabeçalho das páginas internas */
export function PageHeader({ eyebrow, title, intro, crumbs, children }: { eyebrow?: string; title: string; intro?: string; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <header className="container-site pt-20 pb-12 lg:pt-24 lg:pb-16">
      {crumbs ? <Breadcrumbs items={crumbs} /> : null}
      <div className="mt-8 max-w-3xl">
        {eyebrow ? <p className="eyebrow mb-5 text-stone-ink">{eyebrow}</p> : null}
        <h1 className="title-xl">{title}</h1>
        {intro ? <p className="mt-6 max-w-xl text-lg text-stone-ink">{intro}</p> : null}
        {children}
      </div>
    </header>
  )
}
