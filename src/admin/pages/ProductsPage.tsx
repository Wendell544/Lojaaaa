import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { ProductRow } from '../../data/rows'
import { formatPrice, normalize } from '../../lib/format'
import { cx } from '../../lib/cx'
import { friendlyError } from '../backend/types'
import { useData } from '../state'
import { useConfirm, useToast } from '../ui/feedback'
import { Sortable } from '../ui/Sortable'

type Filter = 'todos' | 'visiveis' | 'escondidos' | 'esgotados' | 'novos'

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'visiveis', label: 'No site' },
  { id: 'escondidos', label: 'Escondidos' },
  { id: 'esgotados', label: 'Esgotados' },
  { id: 'novos', label: 'Novos' },
]

function Thumb({ product }: { product: ProductRow }) {
  const cover = product.images?.[0]?.src
  return (
    <div className="h-16 w-13 shrink-0 overflow-hidden rounded bg-sand" style={{ background: cover?.color }}>
      {cover ? <img src={cover.src} alt="" className="h-full w-full object-cover" loading="lazy" /> : null}
    </div>
  )
}

function Badges({ p }: { p: ProductRow }) {
  return (
    <span className="flex flex-wrap gap-1">
      {p.hidden ? <span className="rounded bg-ink px-1.5 py-0.5 text-[0.68rem] text-ivory">Escondido</span> : null}
      {p.stock === 'soldout' ? <span className="rounded bg-line px-1.5 py-0.5 text-[0.68rem]">Esgotado</span> : null}
      {p.is_new ? <span className="rounded bg-blush px-1.5 py-0.5 text-[0.68rem]">Novo</span> : null}
      {p.featured ? <span className="rounded bg-sand px-1.5 py-0.5 text-[0.68rem]">Destaque</span> : null}
    </span>
  )
}

export function ProductsPage() {
  const { rows, saveProduct, deleteProduct, reorderProducts } = useData()
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const filter = (params.get('filtro') as Filter) || 'todos'
  const ordering = params.get('ordenar') === '1'
  const [orderList, setOrderList] = useState<ProductRow[]>([])

  const products = useMemo(() => [...(rows?.products ?? [])].sort((a, b) => a.position - b.position), [rows])
  useEffect(() => {
    if (ordering) setOrderList(products)
  }, [ordering, products])

  const list = useMemo(() => {
    const q = normalize(query)
    return products.filter((p) => {
      if (q && !normalize(`${p.name} ${p.sku}`).includes(q)) return false
      if (category && p.category !== category) return false
      if (filter === 'visiveis') return !p.hidden
      if (filter === 'escondidos') return p.hidden
      if (filter === 'esgotados') return p.stock === 'soldout'
      if (filter === 'novos') return p.is_new
      return true
    })
  }, [products, query, category, filter])

  if (!rows) return null
  const categoryName = new Map(rows.categories.map((c) => [c.slug, c.name]))

  const toggleHidden = async (p: ProductRow) => {
    try {
      const { id, created_at: _c, updated_at: _u, updated_by: _b, ...rest } = p
      await saveProduct({ ...rest, hidden: !p.hidden }, id)
      toast.show({ type: 'success', text: p.hidden ? `“${p.name}” voltou para o site.` : `“${p.name}” foi escondido do site.` })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  const remove = async (p: ProductRow) => {
    const ok = await confirm({
      title: `Excluir “${p.name}”?`,
      message: 'O produto sai do site e do painel. Essa ação não pode ser desfeita. (Se quiser só tirar da vitrine, use “Esconder”.)',
      confirmLabel: 'Excluir produto',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteProduct(p.id)
      toast.show({ type: 'success', text: `“${p.name}” foi excluído.` })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  const saveOrder = async (items: ProductRow[]) => {
    try {
      await reorderProducts(items.map((p) => p.id))
      toast.show({ type: 'success', text: 'Ordem salva. O site já mostra a nova ordem.' })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  return (
    <div className="a-page">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="a-title">Produtos</h1>
          <p className="mt-1 text-[0.88rem] text-stone-ink">{products.length} cadastrados</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={cx('a-btn', ordering ? 'a-btn-primary' : 'a-btn-ghost')}
            onClick={() => setParams(ordering ? {} : { ordenar: '1' })}
            aria-pressed={ordering}
          >
            {ordering ? 'Concluir ordem' : 'Ordenar'}
          </button>
          <Link to="/produtos/novo" className="a-btn a-btn-primary">
            + Novo produto
          </Link>
        </div>
      </header>

      {ordering ? (
        <section aria-label="Ordem dos produtos">
          <p className="mb-4 rounded-md bg-blush px-4 py-3 text-[0.88rem]">
            Arraste pela alça (⋮⋮) para mudar a ordem em que os produtos aparecem no site. A ordem é salva ao soltar.
          </p>
          <Sortable
            items={orderList}
            getKey={(p) => p.id}
            onChange={setOrderList}
            onDrop={(items) => void saveOrder(items)}
            itemLabel={(p) => p.name}
            className="space-y-2"
            itemClassName="rounded-lg bg-white"
            render={(p, handle, index) => (
              <div className="flex items-center gap-3 p-2 pr-4">
                {handle}
                <span className="w-6 text-center text-[0.8rem] text-stone-ink">{index + 1}</span>
                <Thumb product={p} />
                <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                <Badges p={p} />
              </div>
            )}
          />
        </section>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 md:flex-row">
            <label className="sr-only" htmlFor="busca-produtos">
              Buscar produto
            </label>
            <input id="busca-produtos" type="search" placeholder="Buscar pelo nome…" value={query} onChange={(e) => setQuery(e.target.value)} className="a-input md:max-w-xs" />
            <label className="sr-only" htmlFor="filtro-categoria">
              Categoria
            </label>
            <select id="filtro-categoria" value={category} onChange={(e) => setCategory(e.target.value)} className="a-input md:max-w-xs">
              <option value="">Todas as categorias</option>
              {rows.categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto" role="group" aria-label="Filtrar">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setParams(f.id === 'todos' ? {} : { filtro: f.id })}
                className={cx('min-h-10 shrink-0 rounded-full border px-4 text-[0.85rem]', filter === f.id ? 'border-ink bg-ink text-ivory' : 'border-line bg-white')}
              >
                {f.label}
              </button>
            ))}
          </div>

          {list.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
              {list.map((p) => (
                <li key={p.id} className="flex items-center gap-3 p-3">
                  <button type="button" onClick={() => navigate(`/produtos/${p.id}`)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <Thumb product={p} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="block text-[0.8rem] text-stone-ink">
                        {categoryName.get(p.category ?? '') ?? 'Sem categoria'} ·{' '}
                        {p.sale_price ? (
                          <>
                            <s>{formatPrice(Number(p.price))}</s> {formatPrice(Number(p.sale_price))}
                          </>
                        ) : (
                          formatPrice(Number(p.price))
                        )}
                      </span>
                      <span className="mt-1 block">
                        <Badges p={p} />
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <Link to={`/produtos/novo?de=${p.id}`} className="a-btn a-btn-ghost min-h-10 px-3 text-[0.8rem]">
                      Duplicar
                    </Link>
                    <button type="button" className="a-btn a-btn-ghost min-h-10 px-3 text-[0.8rem]" onClick={() => void toggleHidden(p)}>
                      {p.hidden ? 'Mostrar' : 'Esconder'}
                    </button>
                    <button type="button" className="a-btn a-btn-danger min-h-10 px-3 text-[0.8rem]" onClick={() => void remove(p)}>
                      Excluir
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-white p-8 text-center text-stone-ink">
              {products.length ? 'Nenhum produto com esse filtro.' : 'Nenhum produto ainda. Toque em “+ Novo produto”.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
