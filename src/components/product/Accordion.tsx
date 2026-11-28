import type { ReactNode } from 'react'

/** Seção que abre e fecha (usa <details>, acessível e sem JavaScript) */
export function Accordion({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="group border-b border-line" open={open}>
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 py-4">
        <span className="eyebrow">{title}</span>
        <span aria-hidden="true" className="accordion-icon relative h-3 w-3 transition-transform duration-300">
          <span className="absolute top-1/2 left-0 h-px w-3 bg-ink" />
          <span className="absolute top-0 left-1/2 h-3 w-px bg-ink" />
        </span>
      </summary>
      <div className="pb-6">{children}</div>
    </details>
  )
}
