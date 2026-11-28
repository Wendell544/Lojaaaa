import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import './styles/index.css'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
const container = document.getElementById('root')!
document.getElementById('aviso-publicacao')?.remove()

// Endereços antigos com ".html" (ex.: /produto/batom.html) viram o endereço limpo
if (/\.html$/.test(window.location.pathname)) {
  const clean = window.location.pathname.replace(/(index)?\.html$/, '')
  window.history.replaceState(null, '', clean + window.location.search + window.location.hash)
}
// O GitHub aceita /Lojaaaa/ e /lojaaaa/: a comparação ignora maiúsculas e a barra final
const samePath = (a?: string, b?: string) =>
  decodeURIComponent(a ?? '').replace(/\/+$/, '').toLowerCase() === decodeURIComponent(b ?? '').replace(/\/+$/, '').toLowerCase()

const app = (
  <StrictMode>
    <BrowserRouter basename={basename}>
      <App />
    </BrowserRouter>
  </StrictMode>
)

// Páginas pré-renderizadas são "hidratadas". Com filtros na URL (?ordem=...) ou na página 404,
// o conteúdo muda em relação ao HTML gerado, então renderizamos do zero.
const prerendered = container.firstElementChild && samePath(container.dataset.route, window.location.pathname) && !window.location.search
if (prerendered) {
  hydrateRoot(container, app)
} else {
  container.textContent = ''
  createRoot(container).render(app)
}
;(window as unknown as { __hydrated?: boolean }).__hydrated = true
