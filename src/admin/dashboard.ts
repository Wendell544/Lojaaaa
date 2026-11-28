/**
 * "Painel inicial" do /admin: total de produtos, esgotados, últimas edições e atalhos.
 *
 * O Decap CMS não tem página inicial própria, então este painel aparece por cima da
 * primeira seção ("Painel"). Os números vêm de admin/painel.json, gerado a cada publicação.
 */

interface PanelData {
  generatedAt: string
  siteUrl: string
  notes?: string
  totals: { products: number; visible: number; soldOut: number; hidden: number; isNew: number; featured: number }
  soldOut: { slug: string; name: string }[]
  recent: { title: string; type: 'produto' | 'pagina'; slug: string; date: string; author: string }[]
}

const ROUTE = /^#\/collections\/painel\/?$/
const PAGE_LINKS: Record<string, string> = {
  loja: '#/collections/loja/entries/loja',
  categorias: '#/collections/loja/entries/categorias',
  ordem: '#/collections/loja/entries/ordem',
  home: '#/collections/paginas/entries/home',
  sobre: '#/collections/paginas/entries/sobre',
  contato: '#/collections/paginas/entries/contato',
  painel: '#/collections/painel/entries/recados',
}

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

function when(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  if (minutes < 60 * 24) return `há ${Math.round(minutes / 60)} h`
  return dateFormat.format(date)
}

const siteUrl = () => new URL('../', window.location.href).href

const ICONS: Record<string, string> = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  box: '<path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
  sort: '<path d="M8 4v16M4 8l4-4 4 4M16 20V4M20 16l-4 4-4-4"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  note: '<path d="M6 3.5h9l3 3v14H6v-17Z"/><path d="M9 10h6M9 14h6"/>',
}
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`

function view(data: PanelData | null | undefined) {
  const t = data?.totals
  const num = (n?: number) => (typeof n === 'number' ? String(n) : '—')
  const stat = (label: string, value: string, hint: string) =>
    `<a class="pn-stat" href="#/collections/produtos"><span class="pn-stat-num">${value}</span><span class="pn-stat-label">${label}</span><span class="pn-stat-hint">${hint}</span></a>`
  const shortcut = (href: string, name: string, label: string, sub: string, external = false) =>
    `<a class="pn-shortcut" href="${href}"${external ? ' target="_blank" rel="noopener"' : ''}>${icon(name)}<span><strong>${label}</strong><small>${sub}</small></span></a>`

  const recent = data?.recent?.length
    ? `<ul class="pn-list">${data.recent
        .map((r) => {
          const href = r.type === 'produto' ? `#/collections/produtos/entries/${encodeURIComponent(r.slug)}` : PAGE_LINKS[r.slug] ?? '#/'
          return `<li><a href="${href}"><span>${esc(r.title)}</span><small>${esc(when(r.date))}${r.author ? ` · ${esc(r.author)}` : ''}</small></a></li>`
        })
        .join('')}</ul>`
    : '<p class="pn-empty">As últimas edições aparecem aqui depois da primeira publicação.</p>'

  const soldOut = data?.soldOut?.length
    ? `<ul class="pn-list">${data.soldOut
        .map((p) => `<li><a href="#/collections/produtos/entries/${encodeURIComponent(p.slug)}"><span>${esc(p.name)}</span><small>Editar →</small></a></li>`)
        .join('')}</ul>`
    : '<p class="pn-empty">Nenhum produto esgotado. 🎉</p>'

  return `
  <div class="pn-wrap">
    <header class="pn-head">
      <div>
        <p class="pn-eyebrow">Painel da loja</p>
        <h1>Olá! O que vamos fazer hoje?</h1>
        <p class="pn-muted">Cada alteração publicada aparece no site em cerca de 2 minutos.</p>
      </div>
      <a class="pn-btn" href="${esc(data?.siteUrl || siteUrl())}" target="_blank" rel="noopener">${icon('eye')} Ver o site</a>
    </header>

    <section class="pn-stats" aria-label="Resumo">
      ${stat('Produtos no site', num(t?.visible), t ? `${t.products} cadastrados` : 'aguardando publicação')}
      ${stat('Esgotados', num(t?.soldOut), 'aparecem com o selo “Esgotado”')}
      ${stat('Escondidos', num(t?.hidden), 'salvos, mas fora da vitrine')}
      ${stat('Com selo Novo', num(t?.isNew), 'no carrossel de Novidades')}
    </section>

    <section aria-label="Atalhos">
      <h2>Atalhos</h2>
      <div class="pn-shortcuts">
        ${shortcut('#/collections/produtos/new', 'plus', 'Novo produto', 'Cadastrar com fotos e preço')}
        ${shortcut('#/collections/produtos', 'box', 'Produtos', 'Editar, duplicar, esconder')}
        ${shortcut(PAGE_LINKS.home, 'home', 'Página inicial', 'Abertura, destaques, depoimentos')}
        ${shortcut(PAGE_LINKS.categorias, 'grid', 'Categorias', 'Criar, renomear, trocar foto')}
        ${shortcut(PAGE_LINKS.ordem, 'sort', 'Ordem dos produtos', 'Arrastar e soltar')}
        ${shortcut(PAGE_LINKS.loja, 'gear', 'Configurações', 'Logo, WhatsApp, endereço')}
      </div>
    </section>

    <div class="pn-cols">
      <section>
        <h2>Últimas edições</h2>
        ${recent}
      </section>
      <section>
        <h2>Produtos esgotados</h2>
        ${soldOut}
        <h2 class="pn-mt">Recados da equipe</h2>
        <div class="pn-notes">${data?.notes ? esc(data.notes).replace(/\n/g, '<br>') : '<span class="pn-empty">Sem recados.</span>'}</div>
        <a class="pn-link" href="${PAGE_LINKS.painel}">${icon('note')} Editar recados</a>
      </section>
    </div>
    ${data?.generatedAt ? `<p class="pn-foot">Números da última publicação: ${esc(dateFormat.format(new Date(data.generatedAt)))}</p>` : ''}
  </div>`
}

export function setupDashboard() {
  const root = document.createElement('div')
  root.className = 'pn-root'
  root.setAttribute('role', 'region')
  root.setAttribute('aria-label', 'Painel inicial')
  root.hidden = true
  document.body.appendChild(root)

  let data: PanelData | null | undefined
  let loaded = false

  const load = async () => {
    loaded = true
    try {
      const response = await fetch(`painel.json?t=${Date.now()}`, { cache: 'no-store' })
      data = response.ok ? ((await response.json()) as PanelData) : null
    } catch {
      data = null
    }
    render()
  }

  const render = () => {
    root.innerHTML = view(data)
  }

  const place = () => {
    const header = document.querySelector('header')
    root.style.top = `${header ? Math.max(0, header.getBoundingClientRect().bottom) : 0}px`
  }

  const update = () => {
    const loggedIn = !!document.querySelector('header')
    const show = loggedIn && ROUTE.test(window.location.hash)
    root.hidden = !show
    document.documentElement.classList.toggle('pn-open', show)
    if (show) {
      place()
      if (!loaded) {
        render()
        void load()
      }
    }
  }

  window.addEventListener('hashchange', update)
  window.addEventListener('resize', () => !root.hidden && place())
  new MutationObserver(update).observe(document.body, { childList: true, subtree: false })
  // o cabeçalho do Decap aparece só depois do login (e some ao sair)
  window.setInterval(update, 600)
  update()
}
