import { Link } from 'react-router-dom'
import { useCatalog } from '../data/catalog'
import { addressLines, formatPhone } from '../lib/store-info'
import { onlyDigits, whatsappUrl } from '../lib/whatsapp'
import { Logo } from './Logo'
import { SocialLinks } from './SocialLinks'

const linkClass = 'link-line py-1.5 text-[0.95rem]'

export function Footer() {
  const { buildYear, categories, store } = useCatalog()
  const copyright = (store.footer?.copyright || `© {ano} ${store.name}`).replace('{ano}', String(buildYear))
  const address = addressLines(store)
  return (
    <footer className="border-t border-line bg-sand">
      <div className="container-site grid-12 gap-y-12 pt-16 pb-10 md:pt-24">
        <div className="col-span-12 lg:col-span-4">
          <Link to="/" aria-label={`${store.name} — página inicial`} className="inline-block py-1">
            <Logo large />
          </Link>
          {store.footer?.about ? <p className="mt-6 max-w-sm text-[0.95rem] text-stone-ink">{store.footer.about}</p> : null}
          <SocialLinks className="-ml-2.5 mt-6" />
        </div>

        <nav aria-label="Links rápidos" className="col-span-6 sm:col-span-4 lg:col-span-2 lg:col-start-6">
          <h2 className="eyebrow mb-5 font-sans text-stone-ink">Loja</h2>
          <ul className="space-y-1.5">
            <li>
              <Link to="/novidades" className={linkClass}>
                Novidades
              </Link>
            </li>
            <li>
              <Link to="/destaques" className={linkClass}>
                Destaques
              </Link>
            </li>
            <li>
              <Link to="/sobre" className={linkClass}>
                Sobre
              </Link>
            </li>
            <li>
              <Link to="/contato" className={linkClass}>
                Contato
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Categorias" className="col-span-6 sm:col-span-4 lg:col-span-2">
          <h2 className="eyebrow mb-5 font-sans text-stone-ink">Categorias</h2>
          <ul className="space-y-1.5">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link to={`/categoria/${c.slug}`} className={linkClass}>
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-12 sm:col-span-4 lg:col-span-3">
          <h2 className="eyebrow mb-5 font-sans text-stone-ink">Atendimento</h2>
          <ul className="space-y-1.5 text-[0.95rem]">
            {store.whatsapp ? (
              <li>
                <a
                  href={whatsappUrl(store.whatsapp, store.whatsappGeneralMessage ?? 'Olá!')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  WhatsApp {formatPhone(store.whatsapp)}
                </a>
              </li>
            ) : null}
            {store.phone ? (
              <li>
                <a href={`tel:+55${onlyDigits(store.phone)}`} className={linkClass}>
                  Telefone {store.phone}
                </a>
              </li>
            ) : null}
            {store.email ? (
              <li>
                <a href={`mailto:${store.email}`} className={linkClass}>
                  {store.email}
                </a>
              </li>
            ) : null}
          </ul>
          {address.length ? (
            <address className="mt-6 text-[0.95rem] not-italic leading-relaxed text-stone-ink">
              {address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
          ) : null}
          {store.hours?.length ? (
            <dl className="mt-6 space-y-1 text-[0.95rem]">
              {store.hours.map((h) => (
                <div key={h.days} className="flex flex-wrap gap-x-2">
                  <dt className="text-stone-ink">{h.days}:</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      </div>

      <div className="container-site flex flex-col gap-3 border-t border-line py-8 text-[0.8rem] text-stone-ink md:flex-row md:items-center md:justify-between">
        <p>{copyright}</p>
        {store.footer?.note ? <p className="md:max-w-md md:text-right">{store.footer.note}</p> : null}
      </div>
    </footer>
  )
}
