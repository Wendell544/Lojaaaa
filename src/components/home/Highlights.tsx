import { Link } from 'react-router-dom'
import { useCatalog } from '../../data/catalog'
import { cx } from '../../lib/cx'
import { Img } from '../Img'
import { Price } from '../Price'
import { Reveal } from '../Reveal'
import { SectionHeading } from '../SectionHeading'

/** Layout editorial alternando foto grande e texto (3 a 6 produtos escolhidos no painel) */
export function Highlights() {
  const { home, homeHighlights } = useCatalog()
  if (!homeHighlights.length) return null
  return (
    <section aria-labelledby="destaques-titulo" className="section-y">
      <div className="container-site">
        <SectionHeading
          id="destaques-titulo"
          eyebrow={home.highlights?.subtitle || 'Curadoria'}
          title={home.highlights?.title || 'Destaques'}
          align="center"
        />
        <div className="space-y-20 md:space-y-28 lg:space-y-40">
          {homeHighlights.map(({ product, title, text }, i) => {
            const flip = i % 2 === 1
            const cover = product.images[flip ? 1 : 0] ?? product.images[0]
            return (
              <article key={product.slug} className="grid-12 items-center gap-y-8">
                <Reveal className={cx('col-span-12 md:col-span-7', flip ? 'md:col-start-6' : 'md:col-start-1')}>
                  <Link to={`/produto/${product.slug}`} className="group block" tabIndex={-1} aria-hidden="true">
                    <Img
                      image={cover?.image}
                      alt=""
                      ratio="4/5"
                      sizes="(min-width: 768px) 56vw, 100vw"
                      className="rounded-[3px] md:aspect-[5/6]!"
                      imgClassName="photo-zoom"
                    />
                  </Link>
                </Reveal>
                <Reveal
                  delay={120}
                  className={cx(
                    'col-span-12 md:col-span-4 md:row-start-1',
                    flip ? 'md:col-start-1' : 'md:col-start-9',
                  )}
                >
                  <p className="eyebrow text-stone-ink">
                    <span className="text-ink">{String(i + 1).padStart(2, "0")}</span>
                    <span className="mx-3 inline-block h-px w-8 bg-nude align-middle" aria-hidden="true" />
                    {product.categoryName}
                  </p>
                  <h3 className="title-md mt-6">{title || product.name}</h3>
                  <p className="mt-5 text-stone-ink">{text || product.short}</p>
                  <div className="mt-8 border-t border-line pt-6">
                    <p className="font-serif text-xl">{product.name}</p>
                    <Price price={product.price} salePrice={product.salePrice} className="mt-1" />
                  </div>
                  <Link to={`/produto/${product.slug}`} className="btn btn-outline mt-8">
                    Ver produto
                  </Link>
                </Reveal>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
