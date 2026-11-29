import { useState } from 'react'
import { Link } from 'react-router-dom'
import { friendlyError } from '../backend/types'
import { resetDemoData } from '../backend/demo'
import { sampleRowsForSupabase } from '../lib/sample'
import { siteUrl, useAuth, useBackend, useData } from '../state'
import { useConfirm, useToast } from '../ui/feedback'

const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

function when(iso?: string) {
  if (!iso) return ''
  const date = new Date(iso)
  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  if (minutes < 60 * 24) return `há ${Math.round(minutes / 60)} h`
  return dateFormat.format(date)
}

const SETTING_LABEL: Record<string, { label: string; to: string }> = {
  loja: { label: 'Configurações da loja', to: '/configuracoes' },
  home: { label: 'Página inicial', to: '/pagina-inicial' },
  sobre: { label: 'Página Sobre', to: '/paginas' },
  contato: { label: 'Página Contato', to: '/paginas' },
}

export function DashboardPage() {
  const { rows, importRows, setting } = useData()
  const { user } = useAuth()
  const backend = useBackend()
  const toast = useToast()
  const confirm = useConfirm()
  const [importing, setImporting] = useState('')
  if (!rows) return null

  const products = rows.products
  const totals = {
    visible: products.filter((p) => !p.hidden).length,
    soldOut: products.filter((p) => p.stock === 'soldout').length,
    hidden: products.filter((p) => p.hidden).length,
    isNew: products.filter((p) => p.is_new && !p.hidden).length,
  }
  const empty = !setting('loja') && products.length === 0

  const recent = [
    ...products.map((p) => ({ title: p.name, to: `/produtos/${p.id}`, at: p.updated_at, by: p.updated_by })),
    ...rows.categories.map((c) => ({ title: `Categoria ${c.name}`, to: '/categorias', at: c.updated_at, by: c.updated_by })),
    ...rows.settings.map((s) => ({ title: SETTING_LABEL[s.key]?.label ?? s.key, to: SETTING_LABEL[s.key]?.to ?? '/', at: s.updated_at, by: s.updated_by })),
  ]
    .filter((r) => r.at)
    .sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))
    .slice(0, 8)

  const importSample = async () => {
    const ok = await confirm({
      title: 'Importar a loja de exemplo?',
      message: 'Cria categorias, 20 produtos, textos e fotos de exemplo para você ir trocando pelos seus. Dá para editar ou excluir tudo depois.',
      confirmLabel: 'Importar exemplos',
    })
    if (!ok) return
    setImporting('Preparando…')
    try {
      const sample = await sampleRowsForSupabase(backend, (done, total) => setImporting(`Copiando fotos ${done} de ${total}…`))
      setImporting('Salvando produtos…')
      await importRows(sample)
      toast.show({ type: 'success', text: 'Loja de exemplo importada! Já aparece no site.' })
    } catch (e) {
      toast.show({ type: 'error', text: friendlyError(e) })
    } finally {
      setImporting('')
    }
  }

  const stat = (label: string, value: number, hint: string, to: string) => (
    <Link to={to} className="a-card flex flex-col gap-1 transition-shadow hover:shadow-md">
      <span className="font-serif text-5xl leading-none">{value}</span>
      <span className="mt-2 font-medium">{label}</span>
      <span className="text-[0.78rem] text-stone-ink">{hint}</span>
    </Link>
  )

  const shortcut = (to: string, label: string, sub: string) => (
    <Link to={to} className="flex min-h-16 flex-col justify-center rounded-lg border border-transparent bg-white px-4 py-3 transition-colors hover:border-ink">
      <strong className="text-[0.95rem] font-medium">{label}</strong>
      <span className="text-[0.8rem] text-stone-ink">{sub}</span>
    </Link>
  )

  return (
    <div className="a-page">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-stone-ink">Painel da loja</p>
          <h1 className="a-title mt-2">Olá{user?.email ? `, ${user.email.split('@')[0]}` : ''}!</h1>
          <p className="mt-1 text-[0.9rem] text-stone-ink">
            {backend.mode === 'supabase' ? 'Tudo o que você salva aparece no site na hora.' : 'Modo demonstração: as alterações aparecem no site só neste navegador.'}
          </p>
        </div>
        <a href={siteUrl()} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-primary">
          Ver o site ↗
        </a>
      </header>

      {empty ? (
        <section className="a-card mb-8 border-ink">
          <h2 className="font-serif text-2xl">Sua loja ainda está vazia</h2>
          <p className="mt-2 text-[0.9rem] text-stone-ink">
            Comece pela loja de exemplo (categorias, produtos e textos prontos) ou cadastre do zero em Configurações e Produtos.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="a-btn a-btn-primary" onClick={() => void importSample()} disabled={!!importing}>
              {importing || 'Importar loja de exemplo'}
            </button>
            <Link to="/configuracoes" className="a-btn a-btn-ghost">
              Começar do zero
            </Link>
          </div>
        </section>
      ) : null}

      {!empty && !setting('loja') ? (
        <section className="a-card mb-8 border-ink">
          <h2 className="font-serif text-2xl">Falta pouco para a loja aparecer no site</h2>
          <p className="mt-2 text-[0.9rem] text-stone-ink">
            Preencha o nome da loja e o WhatsApp em Configurações. Até lá, o site mostra “Estamos preparando a loja”.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/configuracoes" className="a-btn a-btn-primary">
              Abrir Configurações
            </Link>
          </div>
        </section>
      ) : null}

      <section aria-label="Resumo" className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stat('Produtos no site', totals.visible, `${products.length} cadastrados`, '/produtos')}
        {stat('Esgotados', totals.soldOut, 'com o selo “Esgotado”', '/produtos?filtro=esgotados')}
        {stat('Escondidos', totals.hidden, 'fora da vitrine', '/produtos?filtro=escondidos')}
        {stat('Com selo Novo', totals.isNew, 'no carrossel de Novidades', '/produtos?filtro=novos')}
      </section>

      <section aria-labelledby="atalhos" className="mb-10">
        <h2 id="atalhos" className="eyebrow mb-3 text-stone-ink">
          Atalhos
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {shortcut('/produtos/novo', '+ Novo produto', 'Fotos, preço e variações')}
          {shortcut('/produtos?ordenar=1', 'Ordem dos produtos', 'Arrastar e soltar')}
          {shortcut('/categorias', 'Categorias', 'Criar, renomear, trocar foto')}
          {shortcut('/pagina-inicial', 'Página inicial', 'Abertura, destaques, depoimentos')}
          {shortcut('/configuracoes', 'Configurações', 'Logo, WhatsApp, endereço')}
          {shortcut('/paginas', 'Sobre e Contato', 'Textos das páginas')}
          {backend.mode === 'supabase' ? shortcut('/fotos', 'Fotos guardadas', 'Apagar as que não são mais usadas') : null}
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section aria-labelledby="ultimas">
          <h2 id="ultimas" className="eyebrow mb-3 text-stone-ink">
            Últimas edições
          </h2>
          {recent.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
              {recent.map((r, i) => (
                <li key={i}>
                  <Link to={r.to} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 hover:bg-ivory">
                    <span className="truncate">{r.title}</span>
                    <span className="shrink-0 text-[0.75rem] text-stone-ink">
                      {when(r.at)}
                      {r.by ? ` · ${r.by.split('@')[0]}` : ''}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.9rem] text-stone-ink">As alterações que você salvar aparecem aqui.</p>
          )}
        </section>
        <section aria-labelledby="esgotados">
          <h2 id="esgotados" className="eyebrow mb-3 text-stone-ink">
            Produtos esgotados
          </h2>
          {totals.soldOut ? (
            <ul className="divide-y divide-line overflow-hidden rounded-lg bg-white">
              {products
                .filter((p) => p.stock === 'soldout')
                .map((p) => (
                  <li key={p.id}>
                    <Link to={`/produtos/${p.id}`} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2.5 hover:bg-ivory">
                      <span className="truncate">{p.name}</span>
                      <span className="text-[0.75rem] text-stone-ink">Editar →</span>
                    </Link>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="text-[0.9rem] text-stone-ink">Nenhum produto esgotado.</p>
          )}
          {backend.mode === 'demo' ? (
            <button
              type="button"
              className="a-btn a-btn-ghost mt-6"
              onClick={async () => {
                if (await confirm({ title: 'Voltar aos produtos de exemplo?', message: 'Apaga as alterações feitas no modo demonstração (neste navegador).', confirmLabel: 'Restaurar', danger: true })) {
                  resetDemoData()
                  window.location.reload()
                }
              }}
            >
              Restaurar dados de exemplo
            </button>
          ) : null}
        </section>
      </div>
    </div>
  )
}
