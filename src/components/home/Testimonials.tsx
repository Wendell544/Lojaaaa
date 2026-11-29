import { useCatalog } from '../../data/catalog'
import { Reveal } from '../Reveal'
import { SectionHeading } from '../SectionHeading'

/** Depoimentos estáticos (sem rotação automática) */
export function Testimonials() {
  const { home } = useCatalog()
  const items = home.testimonials?.items ?? []
  if (!items.length) return null
  return (
    <section aria-labelledby="depoimentos-titulo" className="section-y">
      <div className="container-site">
        <SectionHeading id="depoimentos-titulo" eyebrow="Depoimentos" title={home.testimonials?.title || 'Quem usa, conta'} align="center" />
        <ul className="grid gap-12 md:grid-cols-3 md:gap-8 lg:gap-14">
          {items.slice(0, 6).map((t, i) => (
            <Reveal as="li" key={`${t.name}-${i}`} delay={i * 110}>
              <figure className="flex h-full flex-col border-t border-line pt-8">
                <span aria-hidden="true" className="font-serif text-6xl leading-none text-stone">
                  “
                </span>
                <blockquote className="mt-2 flex-1 font-serif text-[1.45rem] font-light italic leading-snug">
                  <p>{t.text}</p>
                </blockquote>
                <figcaption className="mt-8">
                  <span className="eyebrow block">{t.name}</span>
                  {t.city ? <span className="mt-1 block text-sm text-stone-ink">{t.city}</span> : null}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
