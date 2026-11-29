import { useState } from 'react'
import type { AboutContent, ContactContent } from '../../data/types'
import { markdownToHtml } from '../../lib/markdown'
import { cx } from '../../lib/cx'
import { RECIPES } from '../lib/image'
import { useSettingDraft } from '../lib/useSettingDraft'
import { Section, TextArea, TextField, Toggle } from '../ui/fields'
import { ImageField } from '../ui/images'
import { MarkdownField } from '../ui/MarkdownField'
import { PreviewModal } from '../ui/Preview'
import { SaveBar } from '../ui/SaveBar'

export function PagesEditPage() {
  const [tab, setTab] = useState<'sobre' | 'contato'>('sobre')
  return (
    <div className="a-page">
      <header className="mb-6">
        <h1 className="a-title">Sobre e Contato</h1>
      </header>
      <div className="mb-5 inline-flex rounded-md border border-line bg-white p-1" role="tablist" aria-label="Página">
        {(['sobre', 'contato'] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx('min-h-10 rounded px-5 text-[0.9rem]', tab === t ? 'bg-ink text-ivory' : 'text-stone-ink')}
          >
            {t === 'sobre' ? 'Página Sobre' : 'Página Contato'}
          </button>
        ))}
      </div>
      {tab === 'sobre' ? <AboutForm /> : <ContactForm />}
    </div>
  )
}

function AboutForm() {
  const { draft, setDraft, dirty, saving, save, previewRows } = useSettingDraft<AboutContent>('sobre', {
    eyebrow: 'Nossa história',
    title: 'Sobre',
    intro: '',
    image: null,
    imageAlt: '',
    body: '',
    bodyHtml: '',
    signature: '',
  })
  const [preview, setPreview] = useState(false)
  const set = <K extends keyof AboutContent>(key: K, value: AboutContent[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const withHtml = (v: AboutContent) => ({ ...v, bodyHtml: markdownToHtml(v.body) })
  return (
    <>
      <Section title="Página Sobre">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Rótulo pequeno" value={draft.eyebrow ?? ''} onChange={(v) => set('eyebrow', v)} />
          <TextField label="Título" required value={draft.title} onChange={(v) => set('title', v)} />
        </div>
        <TextArea label="Frase de abertura" value={draft.intro ?? ''} onChange={(v) => set('intro', v)} rows={2} />
        <ImageField label="Foto" value={draft.image} onChange={(img) => set('image', img)} recipe={RECIPES.portrait} ratio="4/5" />
        <TextField label="Descrição da foto" value={draft.imageAlt ?? ''} onChange={(v) => set('imageAlt', v)} />
        <MarkdownField label="Texto" value={draft.body ?? ''} onChange={(v) => set('body', v)} rows={10} />
        <TextField label="Assinatura" value={draft.signature ?? ''} onChange={(v) => set('signature', v)} placeholder="Equipe da loja" />
      </Section>
      <SaveBar dirty={dirty} saving={saving} onPreview={() => setPreview(true)} onSave={() => void save(withHtml)} />
      {preview && previewRows() ? (
        <PreviewModal
          rows={{ ...previewRows()!, settings: previewRows()!.settings.map((s) => (s.key === 'sobre' ? { ...s, value: withHtml(draft) as unknown as Record<string, unknown> } : s)) }}
          path="/sobre"
          onClose={() => setPreview(false)}
        />
      ) : null}
    </>
  )
}

function ContactForm() {
  const { draft, setDraft, dirty, saving, save, previewRows } = useSettingDraft<ContactContent>('contato', {
    eyebrow: 'Fale com a gente',
    title: 'Contato',
    intro: '',
    formTitle: 'Envie uma mensagem',
    successMessage: 'Mensagem enviada! Em breve entraremos em contato.',
    showMap: true,
  })
  const [preview, setPreview] = useState(false)
  const set = <K extends keyof ContactContent>(key: K, value: ContactContent[K]) => setDraft((d) => ({ ...d, [key]: value }))
  return (
    <>
      <Section title="Página Contato" description="Telefone, WhatsApp, endereço e horários ficam em Configurações.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Rótulo pequeno" value={draft.eyebrow ?? ''} onChange={(v) => set('eyebrow', v)} />
          <TextField label="Título" required value={draft.title} onChange={(v) => set('title', v)} />
        </div>
        <TextArea label="Texto de abertura" value={draft.intro ?? ''} onChange={(v) => set('intro', v)} rows={2} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Título do formulário" value={draft.formTitle ?? ''} onChange={(v) => set('formTitle', v)} />
          <TextField label="Mensagem depois de enviar" value={draft.successMessage ?? ''} onChange={(v) => set('successMessage', v)} />
        </div>
        <Toggle label="Mostrar o mapa" checked={draft.showMap !== false} onChange={(v) => set('showMap', v)} />
      </Section>
      <SaveBar dirty={dirty} saving={saving} onPreview={() => setPreview(true)} onSave={() => void save()} />
      {preview && previewRows() ? <PreviewModal rows={previewRows()!} path="/contato" onClose={() => setPreview(false)} /> : null}
    </>
  )
}
