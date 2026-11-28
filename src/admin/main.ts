/**
 * Inicialização do painel /admin (Decap CMS).
 * Registra as extensões da loja e então inicia o Decap com o config.yml.
 */
import './admin.css'
import { setupDashboard } from './dashboard'
import { decapGlobals } from './decap'
import { registerGalleryWidget } from './gallery-widget'
import { registerPreviews } from './previews'
import { setupIdleLogout, setupPasswordRecovery } from './session'

/** Minutos sem atividade até sair do painel automaticamente */
const IDLE_MINUTES = 30

/** Espera o Decap carregar (pode vir do CDN reserva) */
async function waitForDecap(timeout = 20_000) {
  const started = Date.now()
  while (!(window as unknown as { CMS?: unknown }).CMS) {
    if (Date.now() - started > timeout) return false
    await new Promise((r) => setTimeout(r, 100))
  }
  return true
}

/** Ajusta alguns textos da tradução em português do Decap */
function tweakPortuguese(CMS: { getLocale?: (l: string) => unknown; registerLocale: (l: string, p: unknown) => void }) {
  try {
    const pt = CMS.getLocale?.('pt') as { editor?: { editorToolbar?: Record<string, string> } } | undefined
    if (!pt?.editor?.editorToolbar) return
    const copy = structuredClone(pt)
    Object.assign(copy.editor!.editorToolbar!, {
      duplicate: 'Duplicar',
      backCollection: ' Editando em %{collectionLabel}',
      deployButtonLabel: 'Ver no site',
      deleteEntry: 'Excluir',
      deletePublishedEntry: 'Excluir',
    })
    CMS.registerLocale('pt', copy)
  } catch {
    /* mantém a tradução original */
  }
}

const ready = await waitForDecap()
const globals = decapGlobals()

if (!ready) {
  document.body.innerHTML =
    '<p style="font:16px system-ui;padding:32px;max-width:480px">Não foi possível carregar o painel. Verifique sua conexão com a internet e recarregue a página.</p>'
} else {
  tweakPortuguese(globals.CMS)
  setupPasswordRecovery()
  setupIdleLogout(IDLE_MINUTES)
  registerGalleryWidget(globals)
  registerPreviews(globals)

  const site = new URL('../', window.location.href).href
  globals.CMS.init({
    config: {
      site_url: site,
      display_url: site,
      logo_url: new URL('../apple-touch-icon.png', window.location.href).href,
    },
  })

  setupDashboard()
}
