import { useCatalog } from '../data/catalog'
import { Icon } from './Icon'
import { Reveal } from './Reveal'

/** Faixa de marca: frase da loja e valores (cruelty-free, curadoria, qualidade) */
export function BrandBand() {
  const { home } = useCatalog()
  const brand = home.brand
  if (!brand?.quote && !brand?.values?.length) return null
  return (
    <section aria-label="Nossos valores" className="section-y bg-blush/70">
      <div className="container-site">
        {brand.quote ? (
          <Reveal className="mx-auto max-w-4xl text-center">
            <span aria-hidden="true" className="mx-auto mb-10 block h-12 w-px bg-nude" />
            <p className="font-serif text-[1.9rem] font-light italic leading-[1.25] tracking-[0.01em] md:text-[2.6rem] lg:text-5xl">
              {brand.quote}
            </p>
          </Reveal>
        ) : null}
        {brand.values?.length ? (
          <ul className="mx-auto mt-16 grid max-w-5xl gap-12 text-center md:mt-24 md:grid-cols-3 md:gap-10">
            {brand.values.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 110} className="flex flex-col items-center">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border border-nude/70 text-ink">
                  <Icon name={v.icon ?? 'estrela'} size={26} strokeWidth={1.1} />
                </span>
                <h3 className="eyebrow mt-6 font-sans">{v.title}</h3>
                {v.text ? <p className="mt-3 max-w-xs text-[0.95rem] text-stone-ink">{v.text}</p> : null}
              </Reveal>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}
