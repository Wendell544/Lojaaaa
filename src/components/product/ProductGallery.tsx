import { useCallback, useEffect, useRef, useState } from 'react'
import type { Product } from '../../data/types'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon'
import { Img } from '../Img'
import { Lightbox } from './Lightbox'

/**
 * Galeria do produto:
 * - celular: deslize entre as fotos; toque abre em tela cheia;
 * - computador: miniaturas ao lado, zoom ao passar o mouse e clique para tela cheia.
 */
export function ProductGallery({ product }: { product: Product }) {
  const images = product.images
  const track = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [lightbox, setLightbox] = useState(false)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [])

  const goTo = useCallback((i: number) => {
    const el = track.current
    if (!el) return
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    setActive(i)
  }, [])

  const onIndex = useCallback(
    (i: number) => {
      setActive(i)
      const el = track.current
      if (el) el.scrollTo({ left: i * el.clientWidth })
    },
    [],
  )

  // Zoom que acompanha o mouse (só em telas com mouse)
  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--zx', `${((e.clientX - rect.left) / rect.width) * 100}%`)
    e.currentTarget.style.setProperty('--zy', `${((e.clientY - rect.top) / rect.height) * 100}%`)
  }

  if (!images.length) {
    return <div className="aspect-[4/5] rounded-[3px] bg-sand" aria-hidden="true" />
  }

  return (
    <div className="flex gap-4 lg:gap-6">
      {images.length > 1 ? (
        <ul className="hidden w-20 shrink-0 flex-col gap-3 lg:flex" aria-label="Miniaturas">
          {images.map((img, i) => (
            <li key={img.image.src}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Ver foto ${i + 1}`}
                aria-current={active === i}
                className={cx(
                  'block w-full overflow-hidden rounded-[2px] border transition-colors',
                  active === i ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <Img image={img.image} alt="" ratio="4/5" sizes="80px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative min-w-0 flex-1">
        <div
          ref={track}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[3px]"
          aria-label={`Fotos de ${product.name}`}
          role="region"
          aria-roledescription="galeria"
        >
          {images.map((img, i) => (
            <button
              key={img.image.src}
              type="button"
              className="zoom-area group relative w-full shrink-0 snap-center cursor-zoom-in overflow-hidden"
              onMouseMove={onMove}
              onClick={() => {
                setActive(i)
                setLightbox(true)
              }}
              aria-label={`Ampliar foto ${i + 1} de ${images.length}: ${img.alt}`}
            >
              <Img
                image={img.image}
                alt={img.alt}
                ratio="4/5"
                priority={i === 0}
                sizes="(min-width: 1024px) 52vw, 100vw"
                imgClassName="zoom-img"
              />
            </button>
          ))}
        </div>

        <span className="pointer-events-none absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-ivory/85 text-ink lg:right-4 lg:bottom-4">
          <Icon name="zoom" size={18} />
        </span>

        {images.length > 1 ? (
          <>
            <div className="mt-4 flex justify-center gap-2 lg:hidden" aria-hidden="true">
              {images.map((img, i) => (
                <span key={img.image.src} className={cx('h-px w-6 transition-colors', active === i ? 'bg-ink' : 'bg-line')} />
              ))}
            </div>
            <button
              type="button"
              className="icon-btn absolute top-1/2 left-3 hidden -translate-y-1/2 bg-ivory/80 lg:inline-flex"
              aria-label="Foto anterior"
              onClick={() => goTo((active - 1 + images.length) % images.length)}
            >
              <Icon name="arrowLeft" size={18} />
            </button>
            <button
              type="button"
              className="icon-btn absolute top-1/2 right-3 hidden -translate-y-1/2 bg-ivory/80 lg:inline-flex"
              aria-label="Próxima foto"
              onClick={() => goTo((active + 1) % images.length)}
            >
              <Icon name="arrowRight" size={18} />
            </button>
          </>
        ) : null}
      </div>

      <Lightbox
        images={images}
        index={active}
        open={lightbox}
        onClose={() => setLightbox(false)}
        onIndex={onIndex}
        title={product.name}
      />
    </div>
  )
}
