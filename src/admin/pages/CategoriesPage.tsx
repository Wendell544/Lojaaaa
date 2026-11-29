import { useEffect, useState } from 'react'
import type { CategoryRow } from '../../data/rows'
import { friendlyError } from '../backend/types'
import { RECIPES, uploadShareImage } from '../lib/image'
import { useUnsavedGuard } from '../lib/useUnsavedGuard'
import { slugify, useBackend, useData } from '../state'
import { useConfirm, useToast } from '../ui/feedback'
import { ChipsField, TextField, Toggle } from '../ui/fields'
import { ImageField } from '../ui/images'
import { Sortable } from '../ui/Sortable'

const blank = (): CategoryRow => ({ slug: '', name: '', description: '', image: null, subcategories: [], hidden: false, position: 0, share_image: null })

export function CategoriesPage() {
  const { rows, reorderCategories } = useData()
  const toast = useToast()
  const [list, setList] = useState<CategoryRow[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (rows) setList([...rows.categories].sort((a, b) => a.position - b.position))
  }, [rows])

  if (!rows) return null
  const count = (slug: string) => rows.products.filter((p) => p.category === slug).length

  const saveOrder = async (items: CategoryRow[]) => {
    try {
      await reorderCategories(items.map((c) => c.slug))
      toast.show({ type: 'success', text: 'Ordem das categorias salva.' })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  return (
    <div className="a-page">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="a-title">Categorias</h1>
          <p className="mt-1 text-[0.88rem] text-stone-ink">Arraste pela alça (⋮⋮) para mudar a ordem no site.</p>
        </div>
        <button
          type="button"
          className="a-btn a-btn-primary"
          onClick={() => {
            setCreating(true)
            setEditing(null)
          }}
        >
          + Nova categoria
        </button>
      </header>

      {creating ? (
        <div className="mb-4">
          <CategoryForm initial={blank()} isNew onDone={() => setCreating(false)} productCount={0} />
        </div>
      ) : null}

      <Sortable
        items={list}
        getKey={(c) => c.slug}
        onChange={setList}
        onDrop={(items) => void saveOrder(items)}
        itemLabel={(c) => c.name}
        className="space-y-2"
        itemClassName="rounded-lg bg-white"
        render={(c, handle) =>
          editing === c.slug ? (
            <CategoryForm initial={c} onDone={() => setEditing(null)} productCount={count(c.slug)} />
          ) : (
            <div className="flex items-center gap-3 p-2 pr-3">
              {handle}
              <div className="h-16 w-13 shrink-0 overflow-hidden rounded bg-sand" style={{ background: c.image?.color }}>
                {c.image ? <img src={c.image.src} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {c.name} {c.hidden ? <span className="ml-1 rounded bg-ink px-1.5 py-0.5 text-[0.68rem] text-ivory">Escondida</span> : null}
                </p>
                <p className="truncate text-[0.8rem] text-stone-ink">
                  {count(c.slug)} produtos{c.subcategories.length ? ` · ${c.subcategories.join(', ')}` : ''}
                </p>
              </div>
              <button type="button" className="a-btn a-btn-ghost min-h-10 px-3 text-[0.82rem]" onClick={() => setEditing(c.slug)}>
                Editar
              </button>
            </div>
          )
        }
      />
      {!list.length && !creating ? <p className="rounded-lg bg-white p-8 text-center text-stone-ink">Nenhuma categoria ainda.</p> : null}
    </div>
  )
}

function CategoryForm({ initial, isNew, onDone, productCount }: { initial: CategoryRow; isNew?: boolean; onDone: () => void; productCount: number }) {
  const { rows, saveCategory, deleteCategory } = useData()
  const backend = useBackend()
  const toast = useToast()
  const confirm = useConfirm()
  const [draft, setDraft] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  useUnsavedGuard(dirty)
  const set = <K extends keyof CategoryRow>(key: K, value: CategoryRow[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const save = async () => {
    const name = draft.name.trim()
    const slug = slugify(draft.slug || name)
    if (!name || !slug) return toast.show({ type: 'error', text: 'Dê um nome à categoria.' })
    if (!isNew && slug !== initial.slug) {
      const ok = await confirm({
        title: 'Mudar o endereço da categoria?',
        message: `O link antigo (/categoria/${initial.slug}) vai parar de funcionar. Os ${productCount} produtos continuam ligados a ela.`,
        confirmLabel: 'Mudar endereço',
      })
      if (!ok) return
    }
    setSaving(true)
    try {
      const row: CategoryRow = { ...draft, name, slug, position: isNew ? (rows?.categories.length ?? 0) : draft.position }
      if (row.image && (row.image.src !== initial.image?.src || !row.share_image)) row.share_image = await uploadShareImage(backend, row.image, `categoria-${slug}`)
      if (!row.image) row.share_image = null
      const { updated_at: _u, updated_by: _b, ...clean } = row
      await saveCategory(clean as CategoryRow, isNew ? undefined : initial.slug)
      toast.show({ type: 'success', text: 'Categoria salva! Já aparece no site.' })
      onDone()
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    const ok = await confirm({
      title: `Excluir a categoria “${initial.name}”?`,
      message: productCount ? `Os ${productCount} produtos dela continuam salvos, mas ficam sem categoria.` : 'Essa ação não pode ser desfeita.',
      confirmLabel: 'Excluir categoria',
      danger: true,
    })
    if (!ok) return
    try {
      await deleteCategory(initial.slug)
      toast.show({ type: 'success', text: 'Categoria excluída.' })
      onDone()
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  return (
    <div className="space-y-4 rounded-lg border-2 border-ink bg-white p-4">
      <p className="font-serif text-xl">{isNew ? 'Nova categoria' : `Editando: ${initial.name}`}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Nome" required value={draft.name} onChange={(v) => setDraft((d) => ({ ...d, name: v, slug: slugTouched ? d.slug : slugify(v) }))} />
        <TextField
          label="Endereço"
          prefix="/categoria/"
          value={draft.slug}
          onChange={(v) => {
            setSlugTouched(true)
            set('slug', slugify(v))
          }}
        />
      </div>
      <TextField label="Descrição curta" value={draft.description} onChange={(v) => set('description', v)} />
      <ImageField label="Foto" value={draft.image} onChange={(img) => set('image', img)} recipe={RECIPES.category} ratio="4/5" hint="Recortada em 4:5 automaticamente." />
      <ChipsField label="Subcategorias" value={draft.subcategories} onChange={(v) => set('subcategories', v)} placeholder="Ex.: Lábios" hint="Digite e aperte Enter. Usadas nos filtros da categoria." />
      <Toggle label="Esconder do site" checked={draft.hidden} onChange={(v) => set('hidden', v)} />
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <button type="button" className="a-btn a-btn-primary" onClick={() => void save()} disabled={saving}>
          {saving ? 'Salvando…' : 'Salvar categoria'}
        </button>
        <button type="button" className="a-btn a-btn-ghost" onClick={onDone}>
          Cancelar
        </button>
        {!isNew ? (
          <button type="button" className="a-btn a-btn-danger ml-auto" onClick={() => void remove()}>
            Excluir
          </button>
        ) : null}
      </div>
    </div>
  )
}
