import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { App } from '../../App'
import { buildCatalog, CatalogProvider } from '../../data/catalog'
import { type ContentRows, contentFromRows } from '../../data/rows'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { cx } from '../../lib/cx'

/**
 * Quadro isolado (iframe) com o site rodando como um app separado:
 * assim ele se comporta como num celular ou computador de verdade.
 */
function Frame({ children, title }: { children: ReactNode; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const root = useRef<Root | null>(null)
  useEffect(() => {
    const doc = ref.current?.contentDocument
    if (!doc) return
    doc.open()
    doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="preview"></div></body></html>')
    doc.close()
    document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => doc.head.appendChild(node.cloneNode(true)))
    root.current = createRoot(doc.getElementById('preview')!)
    return () => {
      const r = root.current
      root.current = null
      setTimeout(() => r?.unmount(), 0)
    }
  }, [])
  useEffect(() => {
    root.current?.render(children)
  })
  return <iframe ref={ref} title={title} className="h-full w-full border-0 bg-ivory" />
}

/** Mostra como o conteúdo vai ficar no site, antes de salvar */
export function PreviewModal({ rows, path, onClose }: { rows: ContentRows; path: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [device, setDevice] = useState<'mobile' | 'desktop'>(() => (window.innerWidth < 900 ? 'mobile' : 'desktop'))
  useFocusTrap(ref, true, onClose)
  const catalog = useMemo(() => {
    const content = contentFromRows(rows)
    return content ? buildCatalog(content, 'off') : null
  }, [rows])

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="Pré-visualização" className="fixed inset-0 z-[80] flex flex-col bg-[#e9e5e0]">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-white px-3 py-2">
        <p className="text-[0.85rem] text-stone-ink">
          <strong className="text-ink">Pré-visualização</strong> — ainda não salvo
        </p>
        <div className="flex items-center gap-2">
          <div className="hidden rounded-md border border-line p-0.5 sm:inline-flex">
            {(['desktop', 'mobile'] as const).map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={device === d}
                onClick={() => setDevice(d)}
                className={cx('min-h-9 rounded px-3 text-[0.82rem]', device === d ? 'bg-ink text-ivory' : 'text-stone-ink')}
              >
                {d === 'desktop' ? 'Computador' : 'Celular'}
              </button>
            ))}
          </div>
          <button type="button" className="a-btn a-btn-primary" onClick={onClose} data-autofocus>
            Fechar
          </button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden p-0 sm:p-4">
        <div className={cx('mx-auto h-full overflow-hidden bg-ivory shadow-xl sm:rounded-lg', device === 'mobile' ? 'max-w-[390px]' : 'max-w-full')}>
          {catalog ? (
            <Frame title="Pré-visualização do site">
              <CatalogProvider value={catalog}>
                <MemoryRouter initialEntries={[path]}>
                  <App />
                </MemoryRouter>
              </CatalogProvider>
            </Frame>
          ) : (
            <p className="p-8 text-stone-ink">Preencha o nome da loja em Configurações para ver a pré-visualização.</p>
          )}
        </div>
      </div>
    </div>
  )
}
