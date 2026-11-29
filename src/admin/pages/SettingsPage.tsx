import { useState } from 'react'
import type { ImageAsset, StoreSettings } from '../../data/types'
import { fillTemplate } from '../../lib/whatsapp'
import { RECIPES, uploadShareImage } from '../lib/image'
import { setIn, useSettingDraft } from '../lib/useSettingDraft'
import { useBackend, useData } from '../state'
import { useToast } from '../ui/feedback'
import { Section, TextArea, TextField } from '../ui/fields'
import { ImageField } from '../ui/images'
import { PreviewModal } from '../ui/Preview'
import { RepeatList } from '../ui/RepeatList'
import { SaveBar } from '../ui/SaveBar'

type Hours = NonNullable<StoreSettings['hours']>[number]

const DEFAULTS: StoreSettings = {
  name: '',
  tagline: '',
  logo: null,
  whatsapp: '',
  whatsappMessage: 'Olá! Vi no site e tenho interesse em: {produto}{variacao} — {preco}. {link}',
  whatsappSoldOutMessage: 'Olá! Vi no site que {produto}{variacao} está esgotado. Pode me avisar quando chegar? {link}',
  whatsappGeneralMessage: 'Olá! Vim pelo site e gostaria de atendimento.',
  email: '',
  phone: '',
  address: { street: '', district: '', city: '', state: '', zip: '' },
  mapQuery: '',
  hours: [],
  social: { instagram: '', instagramHandle: '', tiktok: '', facebook: '', pinterest: '', youtube: '' },
  footer: { about: '', note: '', copyright: '© {ano} Loja. Todos os direitos reservados.' },
  seo: { title: '', description: '', image: null },
  formEndpoint: '',
}

export function SettingsPage() {
  const backend = useBackend()
  const toast = useToast()
  const { setting } = useData()
  const { draft, setDraft, dirty, saving, save, previewRows } = useSettingDraft<StoreSettings>('loja', DEFAULTS)
  const [preview, setPreview] = useState(false)
  const set = (path: (string | number)[], value: unknown) => setDraft((d) => setIn(d, path, value))
  const digits = draft.whatsapp.replace(/\D/g, '')
  const whatsappOk = /^\d{12,13}$/.test(digits)

  const example = fillTemplate(
    draft.whatsappMessage || DEFAULTS.whatsappMessage!,
    { name: 'Batom Matte Veludo', price: 64.9, selection: { Cor: 'Rosé' }, link: 'https://…/produto/batom-matte-veludo' },
    draft.name,
  )

  const onSave = () => {
    if (!draft.name.trim()) return toast.show({ type: 'error', text: 'Preencha o nome da loja.' })
    if (!whatsappOk) return toast.show({ type: 'error', text: 'WhatsApp: use só números com 55 + DDD. Ex.: 5511987654321' })
    void save(async (value) => {
      const next = { ...value, name: value.name.trim(), whatsapp: digits }
      // imagem de compartilhamento do site: a escolhida aqui ou a foto da abertura
      const source = (next.seo?.image ?? (setting<{ hero?: { image?: ImageAsset } }>('home')?.hero?.image ?? null)) as ImageAsset | null
      const previous = setting<StoreSettings>('loja')
      const sourceChanged = source?.src !== (previous?.seo?.image?.src ?? null) || !previous?.shareImage
      if (source && sourceChanged) next.shareImage = (await uploadShareImage(backend, source, 'loja')) ?? previous?.shareImage
      return next
    })
  }

  return (
    <div className="a-page">
      <header className="mb-6">
        <h1 className="a-title">Configurações da loja</h1>
        <p className="mt-1 text-[0.88rem] text-stone-ink">Nome, logo, WhatsApp, endereço, horários, redes sociais e rodapé.</p>
      </header>

      <div className="space-y-5">
        <Section title="Loja">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Nome da loja" required value={draft.name} onChange={(v) => set(['name'], v)} />
            <TextField label="Slogan" value={draft.tagline ?? ''} onChange={(v) => set(['tagline'], v)} placeholder="Cosméticos & Acessórios" />
          </div>
          <ImageField
            label="Logo (opcional)"
            value={draft.logo}
            onChange={(img) => set(['logo'], img)}
            recipe={RECIPES.logo}
            hint="PNG com fundo transparente. Se vazio, o nome da loja aparece em letras elegantes."
          />
        </Section>

        <Section title="WhatsApp" description="Para onde vão os pedidos do botão “Comprar pelo WhatsApp”.">
          <div>
            <TextField
              label="Número do WhatsApp"
              required
              inputMode="tel"
              value={draft.whatsapp}
              onChange={(v) => set(['whatsapp'], v)}
              placeholder="5511987654321"
              hint="Só números: 55 + DDD + número."
            />
            {draft.whatsapp && !whatsappOk ? <p className="mt-1 text-[0.82rem] text-[#9b2c22]">Confira o número: precisa de 55 + DDD (12 ou 13 dígitos).</p> : null}
          </div>
          <TextArea
            label="Mensagem do botão Comprar"
            value={draft.whatsappMessage ?? ''}
            onChange={(v) => set(['whatsappMessage'], v)}
            rows={2}
            hint="Variáveis: {produto} {variacao} {preco} {link} {loja}"
          />
          <div className="rounded-lg bg-[#e7f6dc] px-4 py-3 text-[0.88rem]">
            <p className="mb-1 text-[0.72rem] uppercase tracking-wider text-stone-ink">Exemplo</p>
            {example}
          </div>
          <TextArea label="Mensagem de produto esgotado" value={draft.whatsappSoldOutMessage ?? ''} onChange={(v) => set(['whatsappSoldOutMessage'], v)} rows={2} />
          <TextField label="Mensagem do atendimento geral" value={draft.whatsappGeneralMessage ?? ''} onChange={(v) => set(['whatsappGeneralMessage'], v)} />
        </Section>

        <Section title="Contato e endereço">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="E-mail" type="email" value={draft.email ?? ''} onChange={(v) => set(['email'], v)} />
            <TextField label="Telefone" inputMode="tel" value={draft.phone ?? ''} onChange={(v) => set(['phone'], v)} placeholder="(11) 3333-4444" />
            <TextField label="Rua e número" value={draft.address?.street ?? ''} onChange={(v) => set(['address', 'street'], v)} />
            <TextField label="Bairro" value={draft.address?.district ?? ''} onChange={(v) => set(['address', 'district'], v)} />
            <TextField label="Cidade" value={draft.address?.city ?? ''} onChange={(v) => set(['address', 'city'], v)} />
            <div className="grid grid-cols-2 gap-4">
              <TextField label="UF" value={draft.address?.state ?? ''} onChange={(v) => set(['address', 'state'], v.toUpperCase().slice(0, 2))} />
              <TextField label="CEP" inputMode="numeric" value={draft.address?.zip ?? ''} onChange={(v) => set(['address', 'zip'], v)} />
            </div>
          </div>
          <TextField label="Endereço para o mapa (opcional)" value={draft.mapQuery ?? ''} onChange={(v) => set(['mapQuery'], v)} hint="Se vazio, o mapa usa o endereço acima." />
          <RepeatList<Hours>
            label="Horários"
            items={draft.hours ?? []}
            onChange={(hours) => set(['hours'], hours)}
            create={() => ({ days: '', time: '' })}
            itemLabel={(h) => h.days || 'horário'}
            addLabel="Adicionar horário"
            render={(h, update) => (
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Dias" value={h.days} onChange={(days) => update({ days })} placeholder="Segunda a sexta" />
                <TextField label="Horário" value={h.time} onChange={(time) => update({ time })} placeholder="10h às 19h" />
              </div>
            )}
          />
        </Section>

        <Section title="Redes sociais" description="Cole o link completo do perfil. Deixe vazio o que não usa.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Instagram (link)" type="url" value={draft.social?.instagram ?? ''} onChange={(v) => set(['social', 'instagram'], v)} placeholder="https://www.instagram.com/sualoja" />
            <TextField label="Instagram (@usuário)" value={draft.social?.instagramHandle ?? ''} onChange={(v) => set(['social', 'instagramHandle'], v)} placeholder="@sualoja" />
            <TextField label="TikTok" type="url" value={draft.social?.tiktok ?? ''} onChange={(v) => set(['social', 'tiktok'], v)} />
            <TextField label="Facebook" type="url" value={draft.social?.facebook ?? ''} onChange={(v) => set(['social', 'facebook'], v)} />
            <TextField label="Pinterest" type="url" value={draft.social?.pinterest ?? ''} onChange={(v) => set(['social', 'pinterest'], v)} />
            <TextField label="YouTube" type="url" value={draft.social?.youtube ?? ''} onChange={(v) => set(['social', 'youtube'], v)} />
          </div>
        </Section>

        <Section title="Rodapé">
          <TextArea label="Texto sobre a loja" value={draft.footer?.about ?? ''} onChange={(v) => set(['footer', 'about'], v)} rows={2} />
          <TextArea label="Aviso" value={draft.footer?.note ?? ''} onChange={(v) => set(['footer', 'note'], v)} rows={2} />
          <TextField label="Direitos autorais" value={draft.footer?.copyright ?? ''} onChange={(v) => set(['footer', 'copyright'], v)} hint="{ano} vira o ano atual." />
        </Section>

        <Section title="Google e compartilhamento">
          <TextField label="Título do site" value={draft.seo?.title ?? ''} onChange={(v) => set(['seo', 'title'], v)} maxLength={70} />
          <TextArea label="Descrição do site" value={draft.seo?.description ?? ''} onChange={(v) => set(['seo', 'description'], v)} rows={3} maxLength={160} />
          <ImageField
            label="Imagem de compartilhamento"
            value={draft.seo?.image}
            onChange={(img) => set(['seo', 'image'], img)}
            recipe={RECIPES.share}
            hint="Aparece quando alguém compartilha o site no WhatsApp ou nas redes. Se vazia, usa a foto da abertura."
          />
          <TextField
            label="Endereço do formulário (opcional)"
            type="url"
            value={draft.formEndpoint ?? ''}
            onChange={(v) => set(['formEndpoint'], v)}
            hint="Ex.: endereço do Formspree. Se vazio, o formulário de contato abre o WhatsApp."
          />
        </Section>
      </div>

      <SaveBar dirty={dirty} saving={saving} onPreview={() => setPreview(true)} onSave={onSave} />
      {preview && previewRows() ? <PreviewModal rows={previewRows()!} path="/contato" onClose={() => setPreview(false)} /> : null}
    </div>
  )
}
