import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { cx } from '../lib/cx'
import { Icon } from './Icon'

interface CarouselProps {
  label: string
  children: ReactNode[]
  itemClassName?: string
}

/**
 * Carrossel horizontal: arrastar com o dedo no celular, setas no computador.
 * Usa a rolagem nativa (scroll-snap), então também funciona com teclado e leitores de tela.
 */
export function Carousel({ label, children, itemClassName }: CarouselProps) {
  const track = useRef<HTMLUListElement>(null)
  const [progress, setProgress] = useState(0)
  const [visibleRatio, setVisibleRatio] = useState(0.3)
  const [edges, setEdges] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const el = track.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setProgress(max > 0 ? el.scrollLeft / max : 0)
    setVisibleRatio(el.scrollWidth ? Math.min(1, el.clientWidth / el.scrollWidth) : 1)
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft > max - 8 })
  }, [])

  useEffect(() => {
    update()
    const el = track.current
    if (!el) return
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [update])

  const scroll = (dir: 1 | -1) => {
    const el = track.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  return (
    <div role="region" aria-roledescription="carrossel" aria-label={label}>
      <ul
        ref={track}
        className="no-scrollbar bleed-x flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 md:gap-6 lg:gap-8"
      >
        {children.map((child, i) => (
          <li
            key={i}
            className={cx('w-[72%] shrink-0 snap-start sm:w-[44%] md:w-[31%] lg:w-[23.5%]', itemClassName)}
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${children.length}`}
          >
            {child}
          </li>
        ))}
      </ul>
      <div className="container-site mt-8 flex items-center gap-6">
        <div className="relative h-px flex-1 bg-line" aria-hidden="true">
          <span
            className="absolute inset-y-0 left-0 bg-ink transition-[left] duration-300 ease-out"
            style={{ width: `${visibleRatio * 100}%`, left: `${progress * (1 - visibleRatio) * 100}%` }}
          />
        </div>
        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            className="icon-btn border border-line disabled:opacity-35"
            aria-label="Anterior"
            onClick={() => scroll(-1)}
            disabled={edges.start}
          >
            <Icon name="arrowLeft" size={18} />
          </button>
          <button
            type="button"
            className="icon-btn border border-line disabled:opacity-35"
            aria-label="Próximo"
            onClick={() => scroll(1)}
            disabled={edges.end}
          >
            <Icon name="arrowRight" size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}
