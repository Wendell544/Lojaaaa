import { ContactForm } from '../components/ContactForm'
import { Icon } from '../components/Icon'
import { PageHeader } from '../components/PageHeader'
import { Reveal } from '../components/Reveal'
import { Seo } from '../components/Seo'
import { SocialLinks } from '../components/SocialLinks'
import { useCatalog } from '../data/catalog'
import { addressLines, formatPhone } from '../lib/store-info'
import { onlyDigits, whatsappUrl } from '../lib/whatsapp'

export default function ContactPage() {
  const { contactPage, store } = useCatalog()
  const page = contactPage
  const address = addressLines(store)
  const mapQuery = store.mapQuery?.trim() || address.join(', ')
  const row = 'flex items-start gap-4 py-5 border-b border-line'

  return (
    <>
      <Seo title={page.title} description={page.intro} path="/contato" />
      <PageHeader eyebrow={page.eyebrow} title={page.title} intro={page.intro} crumbs={[{ name: 'Início', path: '/' }, { name: 'Contato' }]} />

      <section className="container-site grid-12 gap-y-16 pb-20 md:pb-28">
        <div className="col-span-12 lg:col-span-5">
          {store.whatsapp ? (
            <a
              href={whatsappUrl(store.whatsapp, store.whatsappGeneralMessage ?? 'Olá!')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary w-full sm:w-auto"
            >
              <Icon name="whatsapp" size={18} /> Conversar no WhatsApp
            </a>
          ) : null}
          <ul className="mt-8 border-t border-line">
            {store.whatsapp ? (
              <li className={row}>
                <Icon name="whatsapp" size={20} className="mt-0.5 shrink-0 text-stone" />
                <div>
                  <p className="eyebrow text-stone-ink">WhatsApp</p>
                  <p className="mt-1">{formatPhone(store.whatsapp)}</p>
                </div>
              </li>
            ) : null}
            {store.phone ? (
              <li className={row}>
                <Icon name="phone" size={20} className="mt-0.5 shrink-0 text-stone" />
                <div>
                  <p className="eyebrow text-stone-ink">Telefone</p>
                  <a href={`tel:+55${onlyDigits(store.phone)}`} className="link-line mt-1">
                    {store.phone}
                  </a>
                </div>
              </li>
            ) : null}
            {store.email ? (
              <li className={row}>
                <Icon name="mail" size={20} className="mt-0.5 shrink-0 text-stone" />
                <div>
                  <p className="eyebrow text-stone-ink">E-mail</p>
                  <a href={`mailto:${store.email}`} className="link-line mt-1">
                    {store.email}
                  </a>
                </div>
              </li>
            ) : null}
            {address.length ? (
              <li className={row}>
                <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-stone" />
                <div>
                  <p className="eyebrow text-stone-ink">Endereço</p>
                  <address className="mt-1 not-italic">
                    {address.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </address>
                </div>
              </li>
            ) : null}
            {store.hours?.length ? (
              <li className={row}>
                <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-stone" />
                <div>
                  <p className="eyebrow text-stone-ink">Horário de atendimento</p>
                  <dl className="mt-1">
                    {store.hours.map((h) => (
                      <div key={h.days} className="flex flex-wrap gap-x-2">
                        <dt className="text-stone-ink">{h.days}:</dt>
                        <dd>{h.time}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </li>
            ) : null}
          </ul>
          <SocialLinks className="-ml-2.5 mt-6" />
        </div>

        <Reveal className="col-span-12 lg:col-span-6 lg:col-start-7">
          <h2 className="title-md mb-10">{page.formTitle || 'Envie uma mensagem'}</h2>
          <ContactForm />
        </Reveal>
      </section>

      {page.showMap !== false && mapQuery ? (
        <section aria-label="Mapa" className="container-site pb-24 md:pb-32">
          <div className="overflow-hidden rounded-[3px] border border-line bg-sand">
            <iframe
              title={`Mapa: ${mapQuery}`}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=16&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block aspect-[4/5] w-full grayscale-[0.85] sepia-[0.15] sm:aspect-[16/9] lg:aspect-[21/8]"
            />
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="eyebrow link-cta mt-6 inline-flex items-center gap-2"
          >
            Abrir no Google Maps <Icon name="arrowUpRight" size={14} />
          </a>
        </section>
      ) : null}
    </>
  )
}
