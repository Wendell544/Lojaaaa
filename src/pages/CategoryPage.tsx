import { useMemo } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Img } from '../components/Img'
import { ProductGrid } from '../components/ProductGrid'
import { Select } from '../components/Select'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'
import { cx } from '../lib/cx'
import { filterProducts, finalPrice, PRICE_RANGES, SORT_OPTIONS, sortProducts, type SortKey } from '../lib/catalog'
import { breadcrumbJsonLd, categoryJsonLd } from '../lib/structured-data'
import { PageLoading } from '../components/PageLoading'
import NotFoundPage from './NotFoundPage'

export default function CategoryPage() {
  const { categoryBySlug, products, live } = useCatalog()
  const { slug = '' } = useParams()
  const category = categoryBySlug.get(slug)
  const [params, setParams] = useSearchParams()

  const all = useMemo(() => products.filter((p) => p.category === slug), [slug])
  const sub = params.get('sub') ?? ''
  const range = params.get('preco') ?? ''
  const sort = (params.get('ordem') as SortKey) || 'relevancia'

  const list = useMemo(() => sortProducts(filterProducts(all, { subcategory: sub, priceRange: range }), sort), [all, sub, range, sort])

  if (!category) return live === 'pending' ? <PageLoading /> : <NotFoundPage />

  // Só mostra subcategorias e faixas de preço que têm produtos
  const subs = category.subcategories.filter((s) => all.some((p) => p.subcategory === s))
  const ranges = PRICE_RANGES.filter((r) => all.some((p) => finalPrice(p) >= r.min && finalPrice(p) < r.max))

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const crumbs = [
    { name: 'Início', path: '/' },
    { name: 'Categorias', path: '/categorias' },
    { name: category.name, path: `/categoria/${category.slug}` },
  ]

  const chip = (active: boolean) =>
    cx(
      'inline-flex min-h-11 shrink-0 items-center rounded-full border px-5 text-sm transition-colors duration-300',
      active ? 'border-ink bg-ink text-ivory' : 'border-line hover:border-ink',
    )

  return (
    <>
      <Seo
        title={category.name}
        description={category.description ? `${category.name}: ${category.description}` : undefined}
        path={`/categoria/${category.slug}`}
        image={category.shareImage}
        jsonLd={[categoryJsonLd(category, all), breadcrumbJsonLd(crumbs)]}
      />

      <header className="container-site grid-12 items-end gap-y-8 pt-20 pb-10 lg:pt-24 lg:pb-14">
        <div className="col-span-12 lg:col-span-7">
          <Breadcrumbs items={crumbs} />
          <h1 className="title-xl mt-8">{category.name}</h1>
          {category.description ? <p className="mt-5 max-w-lg text-lg text-stone-ink">{category.description}</p> : null}
        </div>
        {category.image ? (
          <Img
            image={category.image}
            alt=""
            ratio="4/5"
            sizes="20vw"
            priority
            className="col-span-3 col-start-10 hidden rounded-[3px] lg:block"
          />
        ) : null}
      </header>

      <div className="sticky top-14 z-20 border-y border-line bg-ivory/95 backdrop-blur-md lg:top-16">
        <div className="container-site flex flex-col gap-3 py-3 md:flex-row md:items-center md:gap-6">
          {subs.length ? (
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 md:mx-0 md:flex-1 md:px-0" role="group" aria-label="Subcategorias">
              <button type="button" className={chip(!sub)} aria-pressed={!sub} onClick={() => update('sub', '')}>
                Todos
              </button>
              {subs.map((s) => (
                <button key={s} type="button" className={chip(sub === s)} aria-pressed={sub === s} onClick={() => update('sub', sub === s ? '' : s)}>
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <div className="md:flex-1" />
          )}
          <div className="grid grid-cols-2 gap-4 md:flex md:w-auto md:gap-6">
            <Select
              label="Preço"
              value={range}
              onChange={(v) => update('preco', v)}
              options={[{ value: '', label: 'Todos os preços' }, ...ranges.map((r) => ({ value: r.id, label: r.label }))]}
              className="md:w-44"
            />
            <Select
              label="Ordenar por"
              value={sort}
              onChange={(v) => update('ordem', v === 'relevancia' ? '' : v)}
              options={SORT_OPTIONS}
              className="md:w-48"
            />
          </div>
        </div>
      </div>

      <section className="container-site pt-8 pb-24 md:pb-32" aria-label={`Produtos de ${category.name}`}>
        <p className="eyebrow mb-8 text-stone-ink" aria-live="polite">
          {list.length} {list.length === 1 ? 'produto' : 'produtos'}
        </p>
        {list.length ? (
          <ProductGrid products={list} priorityCount={2} headingLevel="h2" />
        ) : (
          <div className="py-20 text-center">
            <p className="title-md">Nenhum produto encontrado</p>
            <p className="mt-4 text-stone-ink">Tente outra faixa de preço ou subcategoria.</p>
            <button type="button" className="btn btn-outline mt-8" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Limpar filtros
            </button>
          </div>
        )}
      </section>
    </>
  )
}
