import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { ProductRow } from '../../data/rows'
import type { VariantGroup, VariantOption } from '../../data/types'
import { markdownToHtml } from '../../lib/markdown'
import { friendlyError, type NewProduct } from '../backend/types'
import { RECIPES, uploadShareImage } from '../lib/image'
import { useUnsavedGuard } from '../lib/useUnsavedGuard'
import { slugify, useBackend, useData } from '../state'
import { useConfirm, useToast } from '../ui/feedback'
import { PriceField, Section, Segmented, SelectField, TextArea, TextField, Toggle } from '../ui/fields'
import { GalleryField } from '../ui/images'
import { MarkdownField } from '../ui/MarkdownField'
import { PreviewModal } from '../ui/Preview'
import { RepeatList } from '../ui/RepeatList'

function emptyProduct(category: string | null): NewProduct {
  return {
    slug: '',
    name: '',
    category,
    subcategory: '',
    price: 0,
    sale_price: null,
    short: '',
    description: '',
    description_html: '',
    how_to_use: '',
    how_to_use_html: '',
    ingredients: '',
    ingredients_html: '',
    images: [],
    variants: [],
    stock: 'available',
    is_new: true,
    featured: false,
    hidden: false,
    position: 0,
    sku: '',
    seo_title: '',
    seo_description: '',
    share_image: null,
  }
}

function toDraft(p: ProductRow): NewProduct {
  const { id: _id, created_at: _c, updated_at: _u, updated_by: _b, ...rest } = p
  return { ...rest, price: Number(rest.price), sale_price: rest.sale_price === null ? null : Number(rest.sale_price) }
}

export function ProductEditPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const from = params.get('de')
  // um editor novo para cada produto (zera o rascunho ao trocar)
  return <ProductEditor key={`${id ?? 'novo'}-${from ?? ''}`} id={id} duplicateOf={from} />
}

function ProductEditor({ id, duplicateOf }: { id?: string; duplicateOf: string | null }) {
  const { rows, saveProduct, deleteProduct } = useData()
  const backend = useBackend()
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()

  const existing = id ? rows?.products.find((p) => p.id === id) : undefined
  const initial = useMemo<NewProduct>(() => {
    if (existing) return toDraft(existing)
    const original = duplicateOf ? rows?.products.find((p) => p.id === duplicateOf) : undefined
    if (original) {
      const base = toDraft(original)
      let slug = `${base.slug}-copia`
      let n = 2
      while (rows?.products.some((p) => p.slug === slug)) slug = `${base.slug}-copia-${n++}`
      return { ...base, name: `${base.name} (cópia)`, slug, share_image: null }
    }
    return emptyProduct(rows?.categories[0]?.slug ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [baseline, setBaseline] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(!!existing || !!duplicateOf)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const shareFor = useRef(existing?.share_image ? existing.images?.[0]?.src?.src : undefined)
  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  useUnsavedGuard(dirty)

  if (!rows) return null
  if (id && !existing) {
    return (
      <div className="a-page">
        <p>Produto não encontrado.</p>
        <Link to="/produtos" className="a-btn a-btn-ghost mt-4">
          Voltar para os produtos
        </Link>
      </div>
    )
  }

  const set = <K extends keyof NewProduct>(key: K, value: NewProduct[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const category = rows.categories.find((c) => c.slug === draft.category)

  const buildRow = (): NewProduct => ({
    ...draft,
    name: draft.name.trim(),
    slug: slugify(draft.slug || draft.name),
    description_html: markdownToHtml(draft.description),
    how_to_use_html: markdownToHtml(draft.how_to_use),
    ingredients_html: markdownToHtml(draft.ingredients),
    variants: draft.variants
      .map((g) => ({ ...g, name: g.name.trim(), options: g.options.filter((o) => o.label.trim()) }))
      .filter((g) => g.name && g.options.length),
  })

  const validate = () => {
    const next: Record<string, string> = {}
    if (!draft.name.trim()) next.name = 'Dê um nome ao produto.'
    if (!(Number(draft.price) > 0)) next.price = 'Informe o preço.'
    if (draft.sale_price !== null && Number(draft.sale_price) >= Number(draft.price)) next.sale_price = 'O preço promocional precisa ser menor que o preço normal.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const save = async () => {
    if (!validate()) {
      toast.show({ type: 'error', text: 'Confira os campos destacados.' })
      return
    }
    setSaving(true)
    try {
      const row = buildRow()
      if (!id) row.position = Math.min(0, ...rows.products.map((p) => p.position)) - 1
      const cover = row.images[0]?.src
      if (!cover) row.share_image = null
      else if (cover.src !== shareFor.current || !row.share_image) {
        row.share_image = (await uploadShareImage(backend, cover, row.slug)) ?? row.share_image
        shareFor.current = cover.src
      }
      const saved = await saveProduct(row, id)
      const next = toDraft(saved)
      setBaseline(next)
      setDraft(next)
      toast.show({ type: 'success', text: saved.hidden ? 'Produto salvo (escondido do site).' : 'Produto salvo! Já aparece no site.' })
      if (!id) navigate(`/produtos/${saved.id}`, { replace: true })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!id) return
    const ok = await confirm({ title: `Excluir “${draft.name}”?`, message: 'O produto sai do site e do painel. Essa ação não pode ser desfeita.', confirmLabel: 'Excluir produto', danger: true })
    if (!ok) return
    try {
      await deleteProduct(id)
      toast.show({ type: 'success', text: 'Produto excluído.' })
      setBaseline(draft)
      navigate('/produtos', { replace: true })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    }
  }

  const back = async () => {
    if (dirty && !(await confirm({ title: 'Sair sem salvar?', message: 'As alterações deste produto serão perdidas.', confirmLabel: 'Sair sem salvar', danger: true }))) return
    navigate('/produtos')
  }

  const previewRows = () => {
    const row = buildRow()
    const asRow: ProductRow = { ...row, id: id ?? 'pre-visualizacao', hidden: false, slug: row.slug || 'pre-visualizacao', created_at: existing?.created_at ?? new Date().toISOString() }
    return { ...rows, products: [...rows.products.filter((p) => p.id !== id), asRow] }
  }

  return (
    <div className="a-page">
      <header className="mb-6">
        <button type="button" onClick={() => void back()} className="mb-3 inline-flex min-h-10 items-center text-[0.88rem] text-stone-ink hover:text-ink">
          ← Produtos
        </button>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="a-title">{id ? draft.name || 'Produto' : duplicateOf ? 'Duplicar produto' : 'Novo produto'}</h1>
          {dirty ? <span className="rounded-full bg-blush px-3 py-1 text-[0.78rem]">Alterações não salvas</span> : null}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <Section title="Fotos" description="A primeira é a capa. Recorte 4:5 e compactação automáticos.">
            <GalleryField value={draft.images} onChange={(images) => setDraft((d) => ({ ...d, images }))} recipe={RECIPES.product} />
          </Section>

          <Section title="Informações">
            <div>
              <TextField
                label="Nome do produto"
                required
                value={draft.name}
                onChange={(v) => setDraft((d) => ({ ...d, name: v, slug: slugTouched ? d.slug : slugify(v) }))}
              />
              {errors.name ? <p className="mt-1 text-[0.82rem] text-[#9b2c22]">{errors.name}</p> : null}
            </div>
            <TextField
              label="Endereço da página"
              prefix="/produto/"
              value={draft.slug}
              onChange={(v) => {
                setSlugTouched(true)
                set('slug', slugify(v))
              }}
              hint="Criado a partir do nome. Evite mudar depois de divulgar o link."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <PriceField label="Preço" required value={Number(draft.price) || null} onChange={(v) => set('price', v ?? 0)} />
                {errors.price ? <p className="mt-1 text-[0.82rem] text-[#9b2c22]">{errors.price}</p> : null}
              </div>
              <div>
                <PriceField
                  label="Preço promocional"
                  value={draft.sale_price === null ? null : Number(draft.sale_price)}
                  onChange={(v) => set('sale_price', v)}
                  hint="Opcional. O preço normal aparece riscado."
                />
                {errors.sale_price ? <p className="mt-1 text-[0.82rem] text-[#9b2c22]">{errors.sale_price}</p> : null}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Categoria"
                value={draft.category ?? ''}
                onChange={(v) => setDraft((d) => ({ ...d, category: v || null, subcategory: '' }))}
                options={[{ value: '', label: 'Sem categoria' }, ...rows.categories.map((c) => ({ value: c.slug, label: c.name }))]}
              />
              <SelectField
                label="Subcategoria"
                value={draft.subcategory}
                onChange={(v) => set('subcategory', v)}
                options={[{ value: '', label: 'Nenhuma' }, ...(category?.subcategories ?? []).map((s) => ({ value: s, label: s }))]}
                hint={category && !category.subcategories.length ? 'Crie subcategorias em Categorias.' : undefined}
              />
            </div>
            <TextArea label="Resumo" value={draft.short} onChange={(v) => set('short', v)} rows={2} maxLength={220} hint="Uma ou duas frases. Aparece abaixo do preço e no Google." />
          </Section>

          <Section title="Textos">
            <MarkdownField label="Descrição" value={draft.description} onChange={(v) => set('description', v)} />
            <MarkdownField label="Modo de uso" value={draft.how_to_use} onChange={(v) => set('how_to_use', v)} rows={4} tools={['bold', 'italic', 'list', 'numbered']} />
            <MarkdownField label="Ingredientes / composição" value={draft.ingredients} onChange={(v) => set('ingredients', v)} rows={3} tools={['bold', 'italic']} />
          </Section>

          <Section title="Variações" description="Ex.: grupo “Cor” com as opções Rosé e Nude. Cada opção pode ter preço próprio ou estar esgotada.">
            <VariantsEditor value={draft.variants} onChange={(variants) => set('variants', variants)} />
          </Section>
        </div>

        <div className="space-y-5">
          <Section title="Situação">
            <Segmented
              label="Estoque"
              value={draft.stock}
              onChange={(v) => set('stock', v)}
              options={[
                { value: 'available', label: 'Disponível' },
                { value: 'soldout', label: 'Esgotado' },
              ]}
            />
            <Toggle label="Selo “Novo”" hint="Aparece no carrossel de Novidades." checked={draft.is_new} onChange={(v) => set('is_new', v)} />
            <Toggle label="Selo “Destaque”" hint="Aparece na página Destaques." checked={draft.featured} onChange={(v) => set('featured', v)} />
            <Toggle label="Esconder do site" hint="Continua salvo aqui, mas some da vitrine." checked={draft.hidden} onChange={(v) => set('hidden', v)} />
          </Section>
          <Section title="Google">
            <TextField label="Título no Google" value={draft.seo_title} onChange={(v) => set('seo_title', v)} hint="Se vazio, usa o nome." maxLength={70} />
            <TextArea label="Descrição no Google" value={draft.seo_description} onChange={(v) => set('seo_description', v)} rows={3} maxLength={160} />
            <TextField label="Código interno (SKU)" value={draft.sku} onChange={(v) => set('sku', v)} />
          </Section>
          {id ? (
            <section className="a-card space-y-2">
              <Link to={`/produtos/novo?de=${id}`} className="a-btn a-btn-ghost w-full">
                Duplicar produto
              </Link>
              <button type="button" className="a-btn a-btn-danger w-full" onClick={() => void remove()}>
                Excluir produto
              </button>
            </section>
          ) : null}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-5xl items-center justify-end gap-2">
          <button type="button" className="a-btn a-btn-ghost" onClick={() => setPreview(true)}>
            Visualizar
          </button>
          <button type="button" className="a-btn a-btn-primary min-w-32" onClick={() => void save()} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </div>

      {preview ? <PreviewModal rows={previewRows()} path={`/produto/${slugify(draft.slug || draft.name) || 'pre-visualizacao'}`} onClose={() => setPreview(false)} /> : null}
    </div>
  )
}

function VariantsEditor({ value, onChange }: { value: VariantGroup[]; onChange: (v: VariantGroup[]) => void }) {
  return (
    <RepeatList<VariantGroup>
      label="Grupos de variação"
      items={value}
      onChange={onChange}
      create={() => ({ name: '', options: [{ label: '' }] })}
      itemLabel={(g, i) => g.name || `grupo ${i + 1}`}
      addLabel="Adicionar grupo (ex.: Cor, Tamanho)"
      render={(group, update) => (
        <>
          <TextField label="Nome do grupo" value={group.name} onChange={(name) => update({ name })} placeholder="Cor, Tamanho, Volume…" />
          <RepeatList<VariantOption>
            label="Opções"
            items={group.options}
            onChange={(options) => update({ options })}
            create={() => ({ label: '' })}
            itemLabel={(o, i) => o.label || `opção ${i + 1}`}
            addLabel="Adicionar opção"
            render={(option, patch) => (
              <div className="grid gap-3 sm:grid-cols-[1fr_auto_8rem]">
                <TextField label="Nome" value={option.label} onChange={(label) => patch({ label })} placeholder="Rosé, 30 ml, P…" />
                <div>
                  <span className="a-label">Cor</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={`Cor de ${option.label || 'opção'}`}
                      value={option.color || '#c9a99a'}
                      onChange={(e) => patch({ color: e.target.value })}
                      className="h-11 w-14 cursor-pointer rounded-md border border-line bg-white p-1"
                    />
                    {option.color ? (
                      <button type="button" className="text-[0.78rem] underline" onClick={() => patch({ color: undefined })}>
                        sem cor
                      </button>
                    ) : null}
                  </div>
                </div>
                <PriceField label="Preço próprio" value={option.price ?? null} onChange={(price) => patch({ price })} />
                <Toggle className="sm:col-span-3" label="Opção esgotada" checked={!!option.soldOut} onChange={(soldOut) => patch({ soldOut })} />
              </div>
            )}
          />
        </>
      )}
    />
  )
}
