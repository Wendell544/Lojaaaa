import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { ProductGrid } from '../components/ProductGrid'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'
import { searchProducts } from '../lib/catalog'

export default function SearchPage() {
  const { products } = useCatalog()
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const [value, setValue] = useState(q)
  const navigate = useNavigate()
  const results = useMemo(() => searchProducts(products, q), [q])

  return (
    <>
      <Seo title={q ? `Busca: ${q}` : 'Busca'} path="/busca" noindex />
      <PageHeader title="Busca" crumbs={[{ name: 'Início', path: '/' }, { name: 'Busca' }]}>
        <form
          role="search"
          className="mt-10 flex items-center gap-3 border-b border-ink pb-2"
          onSubmit={(e) => {
            e.preventDefault()
            navigate(`/busca?q=${encodeURIComponent(value.trim())}`, { replace: true })
          }}
        >
          <Icon name="search" size={22} className="shrink-0 text-stone" />
          <label htmlFor="busca-pagina" className="sr-only">
            Buscar produtos
          </label>
          <input
            id="busca-pagina"
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Nome do produto ou categoria"
            className="min-h-14 w-full bg-transparent font-serif text-2xl font-light placeholder:text-stone focus:outline-none"
          />
          <button type="submit" className="btn btn-primary shrink-0 px-5">
            Buscar
          </button>
        </form>
      </PageHeader>
      <section className="container-site pb-24 md:pb-32" aria-live="polite" aria-label="Resultados">
        {q ? (
          <p className="eyebrow mb-8 text-stone-ink">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'} para “{q}”
          </p>
        ) : null}
        {results.length ? <ProductGrid products={results} headingLevel="h2" /> : q ? <p className="text-stone-ink">Nenhum produto encontrado. Tente outro termo.</p> : null}
      </section>
    </>
  )
}
