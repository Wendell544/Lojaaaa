import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCatalog } from '../data/catalog'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useLockBodyScroll } from '../hooks/useLockBodyScroll'
import { searchProducts } from '../lib/catalog'
import { cx } from '../lib/cx'
import { normalize } from '../lib/format'
import { Icon } from './Icon'
import { Img } from './Img'
import { Price } from './Price'

/** Busca instantânea por nome e categoria, aberta pelo ícone de lupa */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { categories, products } = useCatalog()
  const ref = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const deferred = useDeferredValue(query)
  const navigate = useNavigate()
  useFocusTrap(ref, open, onClose)
  useLockBodyScroll(open)

  const results = useMemo(() => searchProducts(products, deferred), [deferred])
  const matchingCategories = useMemo(() => {
    const q = normalize(deferred)
    return q ? categories.filter((c) => normalize(c.name).includes(q)) : []
  }, [deferred])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!query.trim()) return
    navigate(`/busca?q=${encodeURIComponent(query.trim())}`)
  }

  const hasQuery = deferred.trim().length > 0

  return (
    <div
      ref={ref}
      id="busca"
      role="dialog"
      aria-modal="true"
      aria-label="Buscar produtos"
      inert={!open}
      className={cx('layer fixed inset-0 z-50', open ? 'is-open visible' : 'invisible')}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        className={cx('absolute inset-0 h-full w-full cursor-default bg-ink/25 transition-opacity duration-500', open ? 'opacity-100' : 'opacity-0')}
        onClick={onClose}
      />
      <div
        className={cx(
          'relative max-h-[100svh] overflow-y-auto border-b border-line bg-ivory transition-[opacity,transform] duration-500 ease-elegant',
          open ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
        )}
      >
        <div className="container-site pt-4 pb-10 lg:pt-8 lg:pb-14">
          <form role="search" onSubmit={submit} className="flex items-center gap-3 border-b border-ink pb-2">
            <Icon name="search" size={22} className="shrink-0 text-stone" />
            <label htmlFor="busca-campo" className="sr-only">
              O que você procura?
            </label>
            <input
              id="busca-campo"
              data-autofocus
              type="search"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="O que você procura?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-14 w-full bg-transparent font-serif text-2xl font-light placeholder:text-stone focus:outline-none lg:text-4xl [&::-webkit-search-cancel-button]:hidden"
            />
            <button type="button" className="icon-btn -mr-2.5 shrink-0" aria-label="Fechar busca" onClick={onClose}>
              <Icon name="close" size={22} />
            </button>
          </form>

          <div className="mt-8" aria-live="polite">
            {!hasQuery ? (
              <div>
                <p className="eyebrow mb-4 text-stone-ink">Sugestões</p>
                <ul className="flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <li key={c.slug}>
                      <Link
                        to={`/categoria/${c.slug}`}
                        className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm transition-colors hover:border-ink"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link to="/novidades" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm transition-colors hover:border-ink">
                      Novidades
                    </Link>
                  </li>
                </ul>
              </div>
            ) : results.length === 0 && matchingCategories.length === 0 ? (
              <p className="text-stone-ink">
                Nenhum produto encontrado para “{deferred}”. Tente outro nome ou{' '}
                <Link to="/contato" className="link-cta text-ink">
                  fale com a gente
                </Link>
                .
              </p>
            ) : (
              <>
                {matchingCategories.length ? (
                  <div className="mb-8">
                    <p className="eyebrow mb-3 text-stone-ink">Categorias</p>
                    <ul className="flex flex-wrap gap-2">
                      {matchingCategories.map((c) => (
                        <li key={c.slug}>
                          <Link
                            to={`/categoria/${c.slug}`}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-sm hover:border-ink"
                          >
                            {c.name} <span className="text-stone-ink">({c.count})</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {results.length ? (
                  <>
                    <p className="eyebrow mb-4 text-stone-ink">
                      {results.length} {results.length === 1 ? 'produto' : 'produtos'}
                    </p>
                    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                      {results.slice(0, 6).map((p) => (
                        <li key={p.slug}>
                          <Link to={`/produto/${p.slug}`} className="group flex items-center gap-4 rounded-[3px] py-1">
                            <Img image={p.images[0]?.image} alt="" ratio="4/5" sizes="64px" className="w-16 shrink-0 rounded-[2px]" />
                            <span className="min-w-0">
                              <span className="eyebrow block text-stone-ink">{p.categoryName}</span>
                              <span className="link-line mt-1 block truncate font-serif text-xl leading-tight">{p.name}</span>
                              <Price price={p.price} salePrice={p.salePrice} className="mt-1 text-sm" />
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {results.length > 6 ? (
                      <Link to={`/busca?q=${encodeURIComponent(deferred.trim())}`} className="eyebrow link-cta mt-8 inline-flex items-center gap-2">
                        Ver todos os {results.length} resultados <Icon name="arrowRight" size={14} />
                      </Link>
                    ) : null}
                  </>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
