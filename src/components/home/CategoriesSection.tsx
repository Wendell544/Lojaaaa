import { useCatalog } from '../../data/catalog'
import { CategoryGrid } from '../CategoryGrid'
import { SectionHeading } from '../SectionHeading'

export function CategoriesSection() {
  const { categories, home } = useCatalog()
  if (!categories.length) return null
  return (
    <section aria-labelledby="categorias-titulo" className="section-y bg-sand/60">
      <div className="container-site">
        <SectionHeading
          id="categorias-titulo"
          eyebrow="Coleções"
          title={home.categories?.title || 'Categorias'}
          subtitle={home.categories?.subtitle}
          link={{ to: '/categorias', label: 'Todas as categorias' }}
        />
        <CategoryGrid categories={categories} />
      </div>
    </section>
  )
}
