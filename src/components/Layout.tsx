import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { refreshCatalog, useCatalog } from '../data/catalog'
import { Footer } from './Footer'
import { Header } from './Header'
import { StoreStatus } from './StoreStatus'
import { WhatsAppFloat } from './WhatsAppFloat'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export function Layout() {
  const { pathname } = useLocation()
  const { content, live } = useCatalog()
  // A transição suave entre páginas só acontece na navegação (não no primeiro carregamento)
  const firstLoad = useRef(true)
  useEffect(() => {
    firstLoad.current = false
    // Confere se algo mudou no painel desde a publicação (preço, estoque, fotos, produtos novos...)
    void refreshCatalog()
  }, [])
  // Publicação sem os dados da loja: mostra "carregando" até eles chegarem do Supabase
  if (content.placeholder) return <StoreStatus live={live} />
  return (
    <>
      <a
        href="#conteudo"
        className="eyebrow fixed top-2 left-2 z-[60] -translate-y-20 rounded-[3px] bg-ink px-4 py-3 text-ivory transition-transform focus:translate-y-0"
      >
        Pular para o conteúdo
      </a>
      <ScrollToTop />
      <Header />
      <main id="conteudo" tabIndex={-1} key={pathname} className={firstLoad.current ? 'focus:outline-none' : 'animate-[page-in_600ms_var(--ease-elegant)_both] focus:outline-none'}>
        <Outlet />
      </main>
      <Footer />
      <WhatsAppFloat hidden={pathname.startsWith('/produto/')} />
    </>
  )
}
