import { useState } from 'react'
import type { BrandIcon, HomeContent, ImageAsset } from '../../data/types'
import { RECIPES, uploadFile } from '../lib/image'
import { setIn, useSettingDraft } from '../lib/useSettingDraft'
import { useBackend, useData } from '../state'
import { useToast } from '../ui/feedback'
import { Section, Segmented, SelectField, TextArea, TextField } from '../ui/fields'
import { ImageField } from '../ui/images'
import { PreviewModal } from '../ui/Preview'
import { RepeatList } from '../ui/RepeatList'
import { SaveBar } from '../ui/SaveBar'

type Highlight = NonNullable<NonNullable<HomeContent['highlights']>['items']>[number]
type Value = NonNullable<NonNullable<HomeContent['brand']>['values']>[number]
type Testimonial = NonNullable<NonNullable<HomeContent['testimonials']>['items']>[number]
type Insta = NonNullable<NonNullable<HomeContent['instagram']>['images']>[number]

const DEFAULTS: HomeContent = {
  hero: { title: '', eyebrow: '', subtitle: '', ctaLabel: 'Explorar coleção', ctaLink: '/categorias', image: null, imageMobile: null, imageAlt: '', video: '', textColor: 'escuro' },
  newArrivals: { title: 'Novidades', subtitle: '' },
  categories: { title: 'Categorias', subtitle: '' },
  highlights: { title: 'Destaques', subtitle: 'Curadoria', items: [] },
  brand: { quote: '', values: [] },
  testimonials: { title: 'Quem usa, conta', items: [] },
  instagram: { title: 'Siga a gente no Instagram', subtitle: '', images: [] },
}

const ICONS: { value: BrandIcon; label: string }[] = [
  { value: 'coelho', label: 'Coelho (cruelty-free)' },
  { value: 'lupa', label: 'Lupa (curadoria)' },
  { value: 'diamante', label: 'Diamante (qualidade)' },
  { value: 'folha', label: 'Folha (natural)' },
  { value: 'coracao', label: 'Coração' },
  { value: 'gota', label: 'Gota' },
  { value: 'estrela', label: 'Estrela' },
  { value: 'presente', label: 'Presente' },
]

export function HomeEditPage() {
  const { rows } = useData()
  const backend = useBackend()
  const toast = useToast()
  const { draft, setDraft, dirty, saving, save, previewRows } = useSettingDraft<HomeContent>('home', DEFAULTS)
  const [preview, setPreview] = useState(false)
  const [videoBusy, setVideoBusy] = useState(false)
  const set = (path: (string | number)[], value: unknown) => setDraft((d) => setIn(d, path, value))
  if (!rows) return null

  const hero = { ...DEFAULTS.hero, ...draft.hero }
  const highlights = draft.highlights?.items ?? []
  const products = [...rows.products].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

  const validate = () => {
    if (!hero.title.trim()) return 'Escreva o título da abertura.'
    if (highlights.length && (highlights.length < 3 || highlights.length > 6)) return 'Escolha de 3 a 6 produtos em Destaques (ou deixe vazio para usar os produtos com selo Destaque).'
    return ''
  }

  return (
    <div className="a-page">
      <header className="mb-6">
        <h1 className="a-title">Página inicial</h1>
        <p className="mt-1 text-[0.88rem] text-stone-ink">Abertura, destaques, faixa de marca, depoimentos e Instagram.</p>
      </header>

      <div className="space-y-5">
        <Section title="Abertura" description="A primeira coisa que aparece no site, em tela cheia." id="abertura">
          <TextField label="Rótulo pequeno" value={hero.eyebrow ?? ''} onChange={(v) => set(['hero', 'eyebrow'], v)} placeholder="Nova coleção" />
          <TextField label="Título" required value={hero.title} onChange={(v) => set(['hero', 'title'], v)} placeholder="Beleza em sua forma mais pura" />
          <TextArea label="Subtítulo" value={hero.subtitle ?? ''} onChange={(v) => set(['hero', 'subtitle'], v)} rows={2} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Texto do botão" value={hero.ctaLabel ?? ''} onChange={(v) => set(['hero', 'ctaLabel'], v)} />
            <TextField label="Link do botão" value={hero.ctaLink ?? ''} onChange={(v) => set(['hero', 'ctaLink'], v)} hint="Ex.: /categorias, /novidades, /categoria/maquiagem" />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <ImageField
              label="Foto (computador)"
              value={hero.image}
              onChange={(img) => set(['hero', 'image'], img)}
              recipe={RECIPES.heroDesktop}
              hint="Horizontal, com pelo menos 2000 px de largura. Deixe espaço livre à esquerda para o texto."
            />
            <ImageField
              label="Foto (celular, opcional)"
              value={hero.imageMobile}
              onChange={(img) => set(['hero', 'imageMobile'], img)}
              recipe={RECIPES.heroMobile}
              ratio="9/16"
              hint="Vertical. Se vazia, usa a foto do computador."
            />
          </div>
          <TextField label="Descrição da foto (acessibilidade)" value={hero.imageAlt ?? ''} onChange={(v) => set(['hero', 'imageAlt'], v)} />
          <div>
            <p className="a-label">Vídeo (opcional, MP4)</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="a-btn a-btn-ghost cursor-pointer">
                {videoBusy ? 'Enviando vídeo…' : hero.video ? 'Trocar vídeo' : 'Enviar vídeo'}
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="sr-only"
                  disabled={videoBusy}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    e.target.value = ''
                    if (!file) return
                    if (file.size > 15 * 1024 * 1024) return toast.show({ type: 'error', text: 'Use um vídeo de até 15 MB.' })
                    setVideoBusy(true)
                    try {
                      set(['hero', 'video'], await uploadFile(backend, file, 'videos'))
                    } catch (err) {
                      toast.show({ type: 'error', text: String((err as Error).message) })
                    } finally {
                      setVideoBusy(false)
                    }
                  }}
                />
              </label>
              {hero.video ? (
                <button type="button" className="a-btn a-btn-danger" onClick={() => set(['hero', 'video'], '')}>
                  Remover vídeo
                </button>
              ) : null}
            </div>
            <p className="a-hint">Quando há vídeo, ele aparece no lugar da foto. Prefira clipes curtos e leves.</p>
          </div>
          <Segmented
            label="Cor do texto"
            value={hero.textColor ?? 'escuro'}
            onChange={(v) => set(['hero', 'textColor'], v)}
            options={[
              { value: 'escuro', label: 'Escuro (foto clara)' },
              { value: 'claro', label: 'Claro (foto escura)' },
            ]}
          />
        </Section>

        <Section title="Novidades e categorias">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Título de Novidades" value={draft.newArrivals?.title ?? ''} onChange={(v) => set(['newArrivals', 'title'], v)} />
            <TextField label="Subtítulo de Novidades" value={draft.newArrivals?.subtitle ?? ''} onChange={(v) => set(['newArrivals', 'subtitle'], v)} />
            <TextField label="Título de Categorias" value={draft.categories?.title ?? ''} onChange={(v) => set(['categories', 'title'], v)} />
            <TextField label="Subtítulo de Categorias" value={draft.categories?.subtitle ?? ''} onChange={(v) => set(['categories', 'subtitle'], v)} />
          </div>
          <p className="a-hint">O carrossel de Novidades mostra sozinho os produtos com o selo “Novo”.</p>
        </Section>

        <Section title="Destaques" description="Layout editorial com 3 a 6 produtos escolhidos aqui. Arraste para ordenar.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Título" value={draft.highlights?.title ?? ''} onChange={(v) => set(['highlights', 'title'], v)} />
            <TextField label="Rótulo" value={draft.highlights?.subtitle ?? ''} onChange={(v) => set(['highlights', 'subtitle'], v)} />
          </div>
          <RepeatList<Highlight>
            label={`Produtos em destaque (${highlights.length} de 6)`}
            items={highlights}
            onChange={(items) => set(['highlights', 'items'], items)}
            create={() => ({ product: products.find((p) => !highlights.some((h) => h.product === p.slug))?.slug ?? '' })}
            itemLabel={(h) => products.find((p) => p.slug === h.product)?.name ?? 'destaque'}
            max={6}
            addLabel="Adicionar produto"
            hint="Se ficar vazio, o site usa os produtos com selo “Destaque”."
            render={(item, update) => (
              <>
                <SelectField label="Produto" value={item.product} onChange={(product) => update({ product })} options={products.map((p) => ({ value: p.slug, label: p.name }))} />
                <TextField label="Título editorial (opcional)" value={item.title ?? ''} onChange={(title) => update({ title })} hint="Se vazio, usa o nome do produto." />
                <TextArea label="Texto (opcional)" value={item.text ?? ''} onChange={(text) => update({ text })} rows={2} hint="Se vazio, usa o resumo do produto." />
              </>
            )}
          />
        </Section>

        <Section title="Faixa de marca">
          <TextArea label="Frase da loja" value={draft.brand?.quote ?? ''} onChange={(v) => set(['brand', 'quote'], v)} rows={2} />
          <RepeatList<Value>
            label="Valores"
            items={draft.brand?.values ?? []}
            onChange={(values) => set(['brand', 'values'], values)}
            create={() => ({ icon: 'estrela', title: '', text: '' })}
            itemLabel={(v) => v.title || 'valor'}
            max={4}
            addLabel="Adicionar valor"
            render={(v, update) => (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SelectField label="Ícone" value={v.icon ?? 'estrela'} onChange={(icon) => update({ icon: icon as BrandIcon })} options={ICONS} />
                  <TextField label="Título" value={v.title} onChange={(title) => update({ title })} placeholder="Cruelty-free" />
                </div>
                <TextArea label="Texto" value={v.text ?? ''} onChange={(text) => update({ text })} rows={2} />
              </>
            )}
          />
        </Section>

        <Section title="Depoimentos" description="Ficam fixos na página (sem rotação automática).">
          <TextField label="Título" value={draft.testimonials?.title ?? ''} onChange={(v) => set(['testimonials', 'title'], v)} />
          <RepeatList<Testimonial>
            label="Depoimentos"
            items={draft.testimonials?.items ?? []}
            onChange={(items) => set(['testimonials', 'items'], items)}
            create={() => ({ name: '', city: '', text: '' })}
            itemLabel={(t) => t.name || 'depoimento'}
            max={6}
            addLabel="Adicionar depoimento"
            render={(t, update) => (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField label="Nome" value={t.name} onChange={(name) => update({ name })} />
                  <TextField label="Cidade" value={t.city ?? ''} onChange={(city) => update({ city })} />
                </div>
                <TextArea label="Depoimento" value={t.text} onChange={(text) => update({ text })} rows={3} />
              </>
            )}
          />
        </Section>

        <Section title="Instagram" description="Até 6 fotos (recortadas em quadrado).">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Título" value={draft.instagram?.title ?? ''} onChange={(v) => set(['instagram', 'title'], v)} />
            <TextField label="Subtítulo" value={draft.instagram?.subtitle ?? ''} onChange={(v) => set(['instagram', 'subtitle'], v)} />
          </div>
          <RepeatList<Insta>
            label="Fotos"
            items={draft.instagram?.images ?? []}
            onChange={(images) => set(['instagram', 'images'], images)}
            create={() => ({ image: null, alt: '', link: '' })}
            itemLabel={(i, n) => i.alt || `foto ${n + 1}`}
            max={6}
            addLabel="Adicionar foto"
            render={(item, update) => (
              <>
                <ImageField label="Foto" value={item.image} onChange={(image) => update({ image: image as ImageAsset | null })} recipe={RECIPES.square} ratio="1/1" />
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField label="Descrição da foto" value={item.alt ?? ''} onChange={(alt) => update({ alt })} />
                  <TextField label="Link do post (opcional)" value={item.link ?? ''} onChange={(link) => update({ link })} />
                </div>
              </>
            )}
          />
        </Section>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        onPreview={() => setPreview(true)}
        onSave={() => {
          const problem = validate()
          if (problem) return toast.show({ type: 'error', text: problem })
          void save()
        }}
      />
      {preview && previewRows() ? <PreviewModal rows={previewRows()!} path="/" onClose={() => setPreview(false)} /> : null}
    </div>
  )
}
