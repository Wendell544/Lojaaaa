import { useCatalog } from '../../data/catalog'
import { Icon } from '../Icon'
import { Img } from '../Img'
import { Reveal } from '../Reveal'

/** Galeria com 6 fotos do Instagram (editadas no painel) */
export function InstagramGallery() {
  const { home, store } = useCatalog()
  const images = (home.instagram?.images ?? []).filter((i) => i.image).slice(0, 6)
  if (!images.length) return null
  const profile = store.social?.instagram
  const handle = store.social?.instagramHandle
  return (
    <section aria-labelledby="instagram-titulo" className="section-y pt-0!">
      <div className="container-site">
        <Reveal className="mb-10 flex flex-col items-center text-center md:mb-14">
          <p className="eyebrow text-stone-ink">{handle || 'Instagram'}</p>
          <h2 id="instagram-titulo" className="title-lg mt-4">
            {home.instagram?.title || 'Siga no Instagram'}
          </h2>
          {home.instagram?.subtitle ? <p className="mt-4 max-w-md text-stone-ink">{home.instagram.subtitle}</p> : null}
        </Reveal>
        <ul className="grid grid-cols-3 gap-1.5 md:gap-3 lg:grid-cols-6">
          {images.map((item, i) => {
            const href = item.link || profile
            const content = (
              <>
                <Img image={item.image} alt={item.alt ?? ''} ratio="1/1" sizes="(min-width: 1024px) 16vw, 33vw" imgClassName="photo-zoom" />
                <span className="absolute inset-0 flex items-center justify-center bg-ink/0 text-ivory opacity-0 transition-all duration-500 group-hover:bg-ink/25 group-hover:opacity-100">
                  <Icon name="instagram" size={26} />
                </span>
              </>
            )
            return (
              <Reveal as="li" key={i} delay={i * 60}>
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative block overflow-hidden rounded-[2px]"
                    aria-label={`${item.alt || 'Foto'} — ver no Instagram (abre em nova aba)`}
                  >
                    {content}
                  </a>
                ) : (
                  <div className="group relative overflow-hidden rounded-[2px]">{content}</div>
                )}
              </Reveal>
            )
          })}
        </ul>
        {profile ? (
          <div className="mt-10 text-center">
            <a href={profile} target="_blank" rel="noopener noreferrer" className="eyebrow link-cta inline-flex items-center gap-2">
              Seguir {handle} <Icon name="arrowUpRight" size={14} />
            </a>
          </div>
        ) : null}
      </div>
    </section>
  )
}
