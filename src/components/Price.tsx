import { discountPercent, formatPrice } from '../lib/format'
import { cx } from '../lib/cx'

interface PriceProps {
  price: number
  salePrice?: number | null
  size?: 'sm' | 'lg'
  className?: string
}

/** Preço com o valor promocional e o preço original riscado */
export function Price({ price, salePrice, size = 'sm', className }: PriceProps) {
  const onSale = !!salePrice && salePrice < price
  const off = discountPercent(price, salePrice)
  return (
    <p className={cx('flex flex-wrap items-baseline gap-x-2.5 gap-y-1', size === 'lg' ? 'text-2xl' : 'text-[0.95rem]', className)}>
      {onSale ? (
        <>
          <span className="sr-only">Preço original:</span>
          <s className={cx('text-stone-ink', size === 'lg' ? 'text-base' : 'text-[0.8rem]')}>{formatPrice(price)}</s>
          <span className="sr-only">Preço promocional:</span>
          <span className="tabular-nums">{formatPrice(salePrice!)}</span>
          {size === 'lg' && off > 0 ? (
            <span className="eyebrow self-center rounded-[2px] bg-ink px-2 py-1 text-ivory">−{off}%</span>
          ) : null}
        </>
      ) : (
        <span className="tabular-nums">{formatPrice(price)}</span>
      )}
    </p>
  )
}
