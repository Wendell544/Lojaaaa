import { type ReactNode, useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { ADMIN_IDLE_MINUTES } from '../config'
import { cx } from '../lib/cx'
import { markActive, useIdleLogout } from './lib/useIdleLogout'
import { siteUrl, useAuth, useBackend, useData } from './state'
import { useToast } from './ui/feedback'

const ICON: Record<string, ReactNode> = {
  painel: <path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z" />,
  produtos: <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9ZM4 7.5 12 12l8-4.5M12 12v9" />,
  categorias: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  inicio: <path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" />,
  paginas: <path d="M6 3.5h9l3 3v14H6zM9 10h6M9 14h6" />,
  fotos: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="1.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 17 5-4.5 3.5 3 2.5-2 5 4" />
    </>
  ),
  config: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  ),
}

const NAV = [
  { to: '/', label: 'Painel', icon: 'painel', end: true },
  { to: '/produtos', label: 'Produtos', icon: 'produtos' },
  { to: '/categorias', label: 'Categorias', icon: 'categorias' },
  { to: '/pagina-inicial', label: 'Página inicial', icon: 'inicio' },
  { to: '/paginas', label: 'Sobre e Contato', icon: 'paginas' },
  { to: '/fotos', label: 'Fotos guardadas', icon: 'fotos' },
  { to: '/configuracoes', label: 'Configurações', icon: 'config' },
]

function NavIcon({ name }: { name: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON[name]}
    </svg>
  )
}

export function AdminLayout() {
  const { user, signOut } = useAuth()
  const backend = useBackend()
  const { setting } = useData()
  const toast = useToast()
  const location = useLocation()
  const [menu, setMenu] = useState(false)
  const warnId = useRef<number | null>(null)
  const storeName = (setting<{ name?: string }>('loja')?.name || 'Loja').trim()

  useEffect(() => setMenu(false), [location.pathname])

  useIdleLogout(
    ADMIN_IDLE_MINUTES,
    () => {
      warnId.current = toast.show({
        type: 'info',
        sticky: true,
        text: 'Você será desconectado em 1 minuto por inatividade.',
        action: { label: 'Continuar conectado', onClick: markActive },
      })
    },
    () => void signOut(`Por segurança, você saiu do painel depois de ${ADMIN_IDLE_MINUTES} minutos sem atividade.`),
    () => {
      if (warnId.current) toast.dismiss(warnId.current)
    },
  )

  const nav = (
    <nav aria-label="Menu do painel" className="flex flex-col gap-1">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cx('flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.92rem] transition-colors', isActive ? 'bg-ink text-ivory' : 'text-ink hover:bg-sand')
          }
        >
          <NavIcon name={item.icon} />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )

  const footer = (
    <div className="space-y-3 border-t border-line pt-4 text-[0.82rem]">
      <a href={siteUrl()} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-ghost w-full">
        Ver o site ↗
      </a>
      <p className="truncate text-stone-ink" title={user?.email}>
        {user?.email}
      </p>
      {backend.mode === 'demo' ? (
        <p className="rounded-md bg-blush px-2 py-1.5 text-[0.75rem] leading-snug">Modo demonstração: as alterações ficam só neste navegador.</p>
      ) : null}
      <button type="button" className="a-btn a-btn-ghost w-full" onClick={() => void signOut()}>
        Sair
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f4f1ed]">
      <a href="#conteudo-admin" className="fixed left-2 top-2 z-[100] -translate-y-20 rounded bg-ink px-4 py-3 text-ivory focus:translate-y-0">
        Pular para o conteúdo
      </a>
      {/* topo no celular */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white px-2 lg:hidden">
        <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-md" aria-label="Abrir menu" aria-expanded={menu} onClick={() => setMenu(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M4 8h16M4 16h16" />
          </svg>
        </button>
        <span className="font-serif text-xl uppercase tracking-[0.25em]">{storeName}</span>
        <a href={siteUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center rounded-md px-3 text-[0.82rem] font-medium">
          Ver site ↗
        </a>
      </header>

      {/* menu lateral */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col justify-between border-r border-line bg-white p-4 lg:flex">
        <div>
          <p className="mb-6 px-3 pt-2 font-serif text-2xl uppercase tracking-[0.25em]">{storeName}</p>
          {nav}
        </div>
        {footer}
      </aside>

      {/* menu no celular */}
      {menu ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu do painel">
          <button type="button" aria-label="Fechar menu" className="absolute inset-0 bg-ink/40" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col justify-between overflow-y-auto bg-white p-4">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <p className="px-3 font-serif text-xl uppercase tracking-[0.25em]">{storeName}</p>
                <button type="button" className="inline-flex h-11 w-11 items-center justify-center rounded-md text-xl" aria-label="Fechar menu" onClick={() => setMenu(false)}>
                  ×
                </button>
              </div>
              {nav}
            </div>
            {footer}
          </div>
        </div>
      ) : null}

      <main id="conteudo-admin" className="lg:pl-64">
        <Outlet />
      </main>
    </div>
  )
}
