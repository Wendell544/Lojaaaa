import { Link } from 'react-router-dom'
import type { Product } from '../data/types'
import { discountPercent } from '../lib/format'
import { Badge } from './Badge'
import { Img } from './Img'
import { Price } from './Price'

interface ProductCardProps {
  product: Product
  /** largura aproximada do cartão na tela, para baixar a foto no tamanho certo */
  sizes?: string
  priority?: boolean
  headingLevel?: 'h2' | 'h3'
}

export function ProductCard({
  product,
  sizes = '(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 46vw',
  priority,
  headingLevel: Heading = 'h3',
}: ProductCardProps) {
  const [cover, second] = product.images
  const off = discountPercent(product.price, product.salePrice)
  return (
    <article className="group relative">
      <Link to={`/produto/${product.slug}`} className="block focus-visible:outline-offset-4">
        <div className="relative overflow-hidden rounded-[3px]">
          <Img image={cover?.image} alt={cover?.alt ?? product.name} ratio="4/5" sizes={sizes} priority={priority} imgClassName="photo-zoom" />
          {second ? (
            <Img
              image={second.image}
              alt=""
              sizes={sizes}
              className="absolute! inset-0 opacity-0 transition-opacity duration-700 ease-elegant [@media(hover:hover)]:group-hover:opacity-100"
              imgClassName="photo-zoom"
            />
          ) : null}
          <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
            {!product.available ? <Badge tone="muted">Esgotado</Badge> : null}
            {product.available && product.isNew ? <Badge>Novo</Badge> : null}
            {product.available && off > 0 ? <Badge tone="dark">−{off}%</Badge> : null}
          </div>
        </div>
        <div className="mt-4 space-y-1.5">
          {product.categoryName ? <p className="eyebrow text-stone-ink">{product.categoryName}</p> : null}
          <Heading className="font-serif text-[1.35rem] leading-tight tracking-[0.015em]">{product.name}</Heading>
          <Price price={product.price} salePrice={product.salePrice} className={product.available ? '' : 'text-stone-ink'} />
        </div>
      </Link>
    </article>
  )
}
