import { Link } from 'react-router-dom'
import { BrandBand } from '../components/BrandBand'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Img } from '../components/Img'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { useCatalog } from '../data/catalog'
import { plainText } from '../lib/format'

export default function AboutPage() {
  const { aboutPage, store } = useCatalog()
  const page = aboutPage
  return (
    <>
      <Seo title={page.title} description={page.intro || plainText(page.body)} path="/sobre" />
      <section className="container-site grid-12 gap-y-12 pt-20 pb-20 md:pb-28 lg:pt-24">
        <div className="col-span-12">
          <Breadcrumbs items={[{ name: 'Início', path: '/' }, { name: 'Sobre' }]} />
        </div>
        <div className="col-span-12 md:col-span-6 lg:col-span-5">
          <Img image={page.image} alt={page.imageAlt ?? ''} ratio="4/5" priority sizes="(min-width: 768px) 45vw, 100vw" className="rounded-[3px]" />
        </div>
        <div className="col-span-12 md:col-span-6 md:pl-4 lg:col-span-6 lg:col-start-7 lg:pt-16">
          {page.eyebrow ? <p className="eyebrow text-stone-ink">{page.eyebrow}</p> : null}
          <h1 className="title-xl mt-5">{page.title}</h1>
          {page.intro ? <p className="mt-8 font-serif text-2xl font-light italic leading-snug md:text-[1.7rem]">{page.intro}</p> : null}
          {page.bodyHtml ? <div className="prose-loja mt-8 text-ink/85" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} /> : null}
          {page.signature ? <p className="eyebrow mt-10">— {page.signature}</p> : null}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/categorias" className="btn btn-primary">
              Conhecer a loja
            </Link>
            <Link to="/contato" className="btn btn-outline">
              Fale com a gente
            </Link>
          </div>
        </div>
      </section>
      <BrandBand />
      <Reveal className="container-site section-y text-center">
        <p className="eyebrow text-stone-ink">{store.tagline}</p>
        <p className="title-lg mx-auto mt-5 max-w-2xl">Escolha com calma. A gente ajuda no que precisar.</p>
      </Reveal>
    </>
  )
}
