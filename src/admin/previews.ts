/**
 * Pré-visualizações do painel: mostram como o conteúdo vai ficar no site
 * enquanto a pessoa edita (antes de clicar em Publicar).
 */
import previewCss from './preview.css?raw'
import { type DecapGlobals, type PreviewProps, toJS } from './decap'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const money = (value: unknown) => (typeof value === 'number' && !Number.isNaN(value) ? brl.format(value) : '')

export function registerPreviews({ CMS, h, createClass }: DecapGlobals) {
  CMS.registerPreviewStyle(previewCss, { raw: true })

  const data = (props: PreviewProps) => toJS<Record<string, any>>(props.entry.get?.('data')) ?? {}
  const asset = (props: PreviewProps, path?: string) => (path ? String(props.getAsset(path) ?? '') : '')

  const price = (p: { price?: number; salePrice?: number | null }) =>
    p.salePrice && p.price && p.salePrice < p.price
      ? h('p', { className: 'pv-price' }, h('s', null, money(p.price)), ' ', h('span', null, money(p.salePrice)))
      : h('p', { className: 'pv-price' }, money(p.price))

  /* ---------- Produto ---------- */
  const ProductPreview = createClass({
    render() {
      const props = this.props as PreviewProps
      const p = data(props)
      const images = (Array.isArray(p.images) ? p.images : []) as { src: string; alt?: string }[]
      const variants = (Array.isArray(p.variants) ? p.variants : []) as { name: string; options?: { label: string; color?: string; soldOut?: boolean }[] }[]
      return h(
        'div',
        { className: 'pv' },
        h('p', { className: 'pv-note' }, 'Pré-visualização da página do produto'),
        h(
          'div',
          { className: 'pv-product' },
          h(
            'div',
            { className: 'pv-gallery' },
            images.length
              ? images.map((img, i) =>
                  h('div', { key: i, className: 'pv-photo' }, h('img', { src: asset(props, img.src), alt: img.alt || '' }), i === 0 ? h('span', { className: 'pv-badge' }, 'Capa') : null),
                )
              : h('div', { className: 'pv-photo pv-empty' }, 'Sem fotos'),
          ),
          h(
            'div',
            { className: 'pv-info' },
            h('p', { className: 'pv-eyebrow' }, [p.category, p.subcategory].filter(Boolean).join(' · ')),
            h('h1', null, p.name || 'Nome do produto'),
            price(p),
            p.stock === 'soldout' ? h('p', { className: 'pv-tag' }, 'Esgotado') : null,
            p.hidden ? h('p', { className: 'pv-tag pv-warn' }, 'Escondido do site') : null,
            h('div', { className: 'pv-tags' }, p.isNew ? h('span', null, 'Novo') : null, p.featured ? h('span', null, 'Destaque') : null),
            p.short ? h('p', { className: 'pv-muted' }, p.short) : null,
            variants.map((g, gi) =>
              h(
                'div',
                { key: gi, className: 'pv-variant' },
                h('p', { className: 'pv-eyebrow' }, g.name),
                h(
                  'div',
                  { className: 'pv-options' },
                  (g.options ?? []).map((o, oi) =>
                    o.color
                      ? h('span', { key: oi, className: `pv-swatch${o.soldOut ? ' is-off' : ''}`, title: o.label, style: { background: o.color } })
                      : h('span', { key: oi, className: `pv-pill${o.soldOut ? ' is-off' : ''}` }, o.label),
                  ),
                ),
              ),
            ),
            h('div', { className: 'pv-button' }, p.stock === 'soldout' ? 'Avise-me quando chegar' : 'Comprar pelo WhatsApp'),
            h('div', { className: 'pv-section' }, h('p', { className: 'pv-eyebrow' }, 'Descrição'), props.widgetFor('description')),
            p.howToUse ? h('div', { className: 'pv-section' }, h('p', { className: 'pv-eyebrow' }, 'Modo de uso'), props.widgetFor('howToUse')) : null,
            p.ingredients ? h('div', { className: 'pv-section' }, h('p', { className: 'pv-eyebrow' }, 'Ingredientes'), props.widgetFor('ingredients')) : null,
          ),
        ),
      )
    },
  })

  /* ---------- Página inicial ---------- */
  const HomePreview = createClass({
    render() {
      const props = this.props as PreviewProps
      const d = data(props)
      const hero = d.hero ?? {}
      const light = hero.textColor === 'claro'
      return h(
        'div',
        { className: 'pv' },
        h('p', { className: 'pv-note' }, 'Pré-visualização da página inicial'),
        h(
          'section',
          { className: `pv-hero${light ? ' is-light' : ''}`, style: hero.image ? { backgroundImage: `url("${asset(props, hero.image)}")` } : undefined },
          h(
            'div',
            { className: 'pv-hero-text' },
            hero.eyebrow ? h('p', { className: 'pv-eyebrow' }, hero.eyebrow) : null,
            h('h1', null, hero.title || 'Título da abertura'),
            hero.subtitle ? h('p', null, hero.subtitle) : null,
            hero.ctaLabel ? h('span', { className: 'pv-button pv-inline' }, hero.ctaLabel) : null,
          ),
        ),
        h(
          'section',
          { className: 'pv-block' },
          h('p', { className: 'pv-eyebrow' }, 'Recém-chegados'),
          h('h2', null, d.newArrivals?.title || 'Novidades'),
          d.newArrivals?.subtitle ? h('p', { className: 'pv-muted' }, d.newArrivals.subtitle) : null,
          h('p', { className: 'pv-muted pv-small' }, 'Mostra automaticamente os produtos com o selo “Novo”.'),
        ),
        h(
          'section',
          { className: 'pv-block' },
          h('p', { className: 'pv-eyebrow' }, d.highlights?.subtitle || 'Curadoria'),
          h('h2', null, d.highlights?.title || 'Destaques'),
          h(
            'ol',
            { className: 'pv-list' },
            ((d.highlights?.items ?? []) as { product: string; title?: string; text?: string }[]).map((item, i) =>
              h('li', { key: i }, h('strong', null, item.title || item.product), item.text ? h('span', null, ` — ${item.text}`) : null),
            ),
          ),
        ),
        d.brand?.quote
          ? h(
              'section',
              { className: 'pv-block pv-band' },
              h('blockquote', null, d.brand.quote),
              h('div', { className: 'pv-values' }, ((d.brand.values ?? []) as { title: string; text?: string }[]).map((v, i) => h('div', { key: i }, h('p', { className: 'pv-eyebrow' }, v.title), h('p', { className: 'pv-muted' }, v.text)))),
            )
          : null,
        h(
          'section',
          { className: 'pv-block' },
          h('h2', null, d.testimonials?.title || 'Depoimentos'),
          h(
            'div',
            { className: 'pv-testimonials' },
            ((d.testimonials?.items ?? []) as { name: string; city?: string; text: string }[]).map((t, i) =>
              h('figure', { key: i }, h('blockquote', null, `“${t.text}”`), h('figcaption', null, [t.name, t.city].filter(Boolean).join(' · '))),
            ),
          ),
        ),
        h(
          'section',
          { className: 'pv-block' },
          h('h2', null, d.instagram?.title || 'Instagram'),
          h(
            'div',
            { className: 'pv-insta' },
            ((d.instagram?.images ?? []) as { image?: string; alt?: string }[]).map((img, i) => h('img', { key: i, src: asset(props, img.image), alt: img.alt || '' })),
          ),
        ),
      )
    },
  })

  /* ---------- Categorias ---------- */
  const CategoriesPreview = createClass({
    render() {
      const props = this.props as PreviewProps
      const items = (data(props).items ?? []) as { name: string; image?: string; description?: string; hidden?: boolean; subcategories?: { name: string }[] }[]
      return h(
        'div',
        { className: 'pv' },
        h('p', { className: 'pv-note' }, 'Pré-visualização das categorias (na ordem do site)'),
        h(
          'div',
          { className: 'pv-cats' },
          items.map((c, i) =>
            h(
              'div',
              { key: i, className: `pv-cat${c.hidden ? ' is-off' : ''}` },
              h('div', { className: 'pv-photo' }, c.image ? h('img', { src: asset(props, c.image), alt: '' }) : null),
              h('h3', null, c.name),
              h('p', { className: 'pv-muted pv-small' }, (c.subcategories ?? []).map((s) => s.name).join(' · ')),
              c.hidden ? h('p', { className: 'pv-tag pv-warn' }, 'Escondida') : null,
            ),
          ),
        ),
      )
    },
  })

  /* ---------- Sobre ---------- */
  const AboutPreview = createClass({
    render() {
      const props = this.props as PreviewProps
      const d = data(props)
      return h(
        'div',
        { className: 'pv' },
        h('p', { className: 'pv-note' }, 'Pré-visualização da página Sobre'),
        h(
          'div',
          { className: 'pv-product' },
          h('div', { className: 'pv-gallery' }, h('div', { className: 'pv-photo' }, d.image ? h('img', { src: asset(props, d.image), alt: '' }) : null)),
          h(
            'div',
            { className: 'pv-info' },
            h('p', { className: 'pv-eyebrow' }, d.eyebrow),
            h('h1', null, d.title),
            d.intro ? h('p', { className: 'pv-intro' }, d.intro) : null,
            h('div', { className: 'pv-section' }, props.widgetFor('body')),
            d.signature ? h('p', { className: 'pv-eyebrow' }, `— ${d.signature}`) : null,
          ),
        ),
      )
    },
  })

  /* ---------- Configurações da loja ---------- */
  const StorePreview = createClass({
    render() {
      const props = this.props as PreviewProps
      const d = data(props)
      const sample = String(d.whatsappMessage || '')
        .replace('{produto}', 'Batom Matte Veludo')
        .replace('{variacao}', ' (Cor: Rosé)')
        .replace('{preco}', 'R$ 64,90')
        .replace('{link}', 'https://…/produto/batom-matte-veludo')
        .replace('{loja}', d.name || '')
      return h(
        'div',
        { className: 'pv' },
        h('p', { className: 'pv-note' }, 'Pré-visualização dos dados da loja'),
        h(
          'div',
          { className: 'pv-block pv-center' },
          d.logo ? h('img', { className: 'pv-logo', src: asset(props, d.logo), alt: d.name }) : h('p', { className: 'pv-wordmark' }, d.name),
          d.tagline ? h('p', { className: 'pv-eyebrow' }, d.tagline) : null,
        ),
        h(
          'div',
          { className: 'pv-block' },
          h('p', { className: 'pv-eyebrow' }, 'Exemplo de mensagem no WhatsApp'),
          h('div', { className: 'pv-bubble' }, sample || '—'),
          h('p', { className: 'pv-muted pv-small' }, `Número: ${d.whatsapp || '—'}`),
        ),
        h(
          'div',
          { className: 'pv-block pv-footer' },
          h('div', null, h('p', { className: 'pv-eyebrow' }, 'Endereço'), h('p', null, [d.address?.street, d.address?.district, d.address?.city, d.address?.state].filter(Boolean).join(', '))),
          h('div', null, h('p', { className: 'pv-eyebrow' }, 'Horários'), ((d.hours ?? []) as { days: string; time: string }[]).map((x, i) => h('p', { key: i }, `${x.days}: ${x.time}`))),
          h('div', null, h('p', { className: 'pv-eyebrow' }, 'Rodapé'), h('p', { className: 'pv-muted' }, d.footer?.about)),
        ),
      )
    },
  })

  CMS.registerPreviewTemplate('produtos', ProductPreview)
  CMS.registerPreviewTemplate('home', HomePreview)
  CMS.registerPreviewTemplate('categorias', CategoriesPreview)
  CMS.registerPreviewTemplate('sobre', AboutPreview)
  CMS.registerPreviewTemplate('loja', StorePreview)
}
