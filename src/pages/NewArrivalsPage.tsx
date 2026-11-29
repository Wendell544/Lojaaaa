import { PageHeader } from '../components/PageHeader'
import { ProductGrid } from '../components/ProductGrid'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'

export default function NewArrivalsPage() {
  const { home, newProducts, products } = useCatalog()
  const list = newProducts.length ? newProducts : [...products].sort((a, b) => Date.parse(b.date ?? '') - Date.parse(a.date ?? '')).slice(0, 12)
  return (
    <>
      <Seo title="Novidades" description={home.newArrivals?.subtitle || 'Os lançamentos mais recentes da loja.'} path="/novidades" />
      <PageHeader
        eyebrow="Recém-chegados"
        title={home.newArrivals?.title || 'Novidades'}
        intro={home.newArrivals?.subtitle}
        crumbs={[{ name: 'Início', path: '/' }, { name: 'Novidades' }]}
      />
      <section className="container-site pb-24 md:pb-32" aria-label="Produtos novos">
        <ProductGrid products={list} priorityCount={2} headingLevel="h2" />
      </section>
    </>
  )
}
