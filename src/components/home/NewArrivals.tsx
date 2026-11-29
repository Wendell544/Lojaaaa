import { useCatalog } from '../../data/catalog'
import { Carousel } from '../Carousel'
import { ProductCard } from '../ProductCard'
import { SectionHeading } from '../SectionHeading'

/** Carrossel com os produtos mais recentes marcados como "Novo" */
export function NewArrivals() {
  const { home, newProducts, products } = useCatalog()
  const list = (newProducts.length ? newProducts : [...products].sort((a, b) => Date.parse(b.date ?? '') - Date.parse(a.date ?? ''))).slice(0, 12)
  if (!list.length) return null
  return (
    <section aria-labelledby="novidades-titulo" className="section-y overflow-hidden">
      <div className="container-site">
        <SectionHeading
          id="novidades-titulo"
          eyebrow="Recém-chegados"
          title={home.newArrivals?.title || 'Novidades'}
          subtitle={home.newArrivals?.subtitle}
          link={{ to: '/novidades', label: 'Ver todas' }}
        />
      </div>
      <Carousel label={home.newArrivals?.title || 'Novidades'}>
        {list.map((p) => (
          <ProductCard key={p.slug} product={p} sizes="(min-width: 1024px) 23vw, (min-width: 768px) 31vw, (min-width: 640px) 44vw, 72vw" />
        ))}
      </Carousel>
    </section>
  )
}
