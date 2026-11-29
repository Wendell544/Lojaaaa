import { PageHeader } from '../components/PageHeader'
import { ProductGrid } from '../components/ProductGrid'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'

export default function HighlightsPage() {
  const { featuredProducts, home, homeHighlights } = useCatalog()
  const seen = new Set<string>()
  const list = [...homeHighlights.map((h) => h.product), ...featuredProducts].filter((p) => !seen.has(p.slug) && seen.add(p.slug))
  return (
    <>
      <Seo title="Destaques" description="Os produtos preferidos da nossa curadoria." path="/destaques" />
      <PageHeader
        eyebrow={home.highlights?.subtitle || 'Curadoria'}
        title={home.highlights?.title || 'Destaques'}
        intro="Os favoritos da nossa equipe, escolhidos a dedo para os seus rituais de beleza."
        crumbs={[{ name: 'Início', path: '/' }, { name: 'Destaques' }]}
      />
      <section className="container-site pb-24 md:pb-32" aria-label="Produtos em destaque">
        <ProductGrid products={list} priorityCount={2} headingLevel="h2" />
      </section>
    </>
  )
}
