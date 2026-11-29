import { CategoryGrid } from '../components/CategoryGrid'
import { PageHeader } from '../components/PageHeader'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'

export default function CategoriesPage() {
  const { categories, home } = useCatalog()
  return (
    <>
      <Seo
        title="Categorias"
        description={`Explore por categoria: ${categories.map((c) => c.name).join(', ')}.`}
        path="/categorias"
      />
      <PageHeader
        eyebrow="Coleções"
        title={home.categories?.title || 'Categorias'}
        intro={home.categories?.subtitle}
        crumbs={[{ name: 'Início', path: '/' }, { name: 'Categorias' }]}
      />
      <section className="container-site pb-24 md:pb-32" aria-label="Todas as categorias">
        <CategoryGrid categories={categories} headingLevel="h2" />
      </section>
    </>
  )
}
