import { Link } from 'react-router-dom'
import { Seo } from '../components/Seo'

export default function NotFoundPage() {
  return (
    <>
      <Seo title="Página não encontrada" path="/404" noindex />
      <section className="container-site flex min-h-[70vh] flex-col items-center justify-center pt-24 pb-24 text-center">
        <p className="eyebrow text-stone-ink">Erro 404</p>
        <h1 className="title-xl mt-6">Página não encontrada</h1>
        <p className="mt-6 max-w-md text-stone-ink">O endereço pode ter mudado ou o produto não está mais na vitrine.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">
            Página inicial
          </Link>
          <Link to="/categorias" className="btn btn-outline">
            Ver categorias
          </Link>
        </div>
      </section>
    </>
  )
}
