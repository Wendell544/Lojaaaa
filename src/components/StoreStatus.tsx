import { useLocation } from 'react-router-dom'
import type { LiveStatus } from '../data/catalog'
import { Seo } from './Seo'

/**
 * Quando a publicação não tem os dados da loja (loja ainda não configurada no painel ou
 * Supabase fora do ar no momento da publicação): carregando → loja em preparação / falha.
 * Nunca mostra produtos de exemplo.
 */
export function StoreStatus({ live }: { live: LiveStatus }) {
  const { pathname } = useLocation()
  const frame = (children: React.ReactNode) => (
    <>
      <Seo path={pathname} />
      <main id="conteudo" className="container-site flex min-h-svh flex-col items-center justify-center py-24 text-center">
        {children}
      </main>
    </>
  )

  if (live === 'ready') {
    return frame(
      <>
        <p className="eyebrow text-stone-ink">Em breve</p>
        <h1 className="title-xl mt-6">Estamos preparando a loja</h1>
        <p className="mt-6 max-w-md text-stone-ink">Volte daqui a pouquinho para conhecer os produtos.</p>
      </>,
    )
  }
  if (live === 'error') {
    return frame(
      <>
        <h1 className="title-xl">Não foi possível abrir a loja agora</h1>
        <p className="mt-6 max-w-md text-stone-ink">Verifique sua conexão com a internet e tente de novo.</p>
        <button type="button" className="btn btn-primary mt-10" onClick={() => window.location.reload()}>
          Tentar de novo
        </button>
      </>,
    )
  }
  return frame(
    <span className="eyebrow animate-pulse text-stone-ink" aria-busy="true" aria-live="polite">
      Carregando…
    </span>,
  )
}
