import type { Product } from '../data/types'
import { cx } from '../lib/cx'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

export function ProductGrid({
  products,
  className,
  priorityCount = 0,
  headingLevel = 'h3',
}: {
  products: Product[]
  className?: string
  priorityCount?: number
  /** use "h2" quando a grade vem logo abaixo do título principal (h1) da página */
  headingLevel?: 'h2' | 'h3'
}) {
  return (
    <ul className={cx('grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 md:gap-x-6 xl:grid-cols-4 xl:gap-x-8', className)}>
      {products.map((p, i) => (
        <Reveal as="li" key={p.slug} delay={(i % 4) * 70}>
          <ProductCard product={p} priority={i < priorityCount} headingLevel={headingLevel} />
        </Reveal>
      ))}
    </ul>
  )
}
