import { useCallback, useEffect, useRef, useState } from 'react'
import type { ImageAsset } from '../../data/types'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon'

interface LightboxProps {
  images: { image: ImageAsset; alt: string }[]
  index: number
  open: boolean
  onClose: () => void
  onIndex: (index: number) => void
  title: string
}

/** Galeria em tela cheia: toque/clique para ampliar e arraste para ver os detalhes */
export function Lightbox({ images, index, open, onClose, onIndex, title }: LightboxProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [zoomed, setZoomed] = useState(false)
  const [origin, setOrigin] = useState({ x: 50, y: 50 })
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)
  useFocusTrap(ref, open, onClose)
  useLockBodyScroll(open)

  const go = useCallback(
    (dir: 1 | -1) => {
      setZoomed(false)
      onIndex((index + dir + images.length) % images.length)
    },
    [index, images.length, onIndex],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, go])

  useEffect(() => setZoomed(false), [open])

  const current = images[index]
  if (!current) return null

  const pointFrom = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) / rect.width) * 100, y: ((e.clientY - rect.top) / rect.height) * 100 }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, ox: origin.x, oy: origin.y, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!zoomed) return
    if (e.pointerType === 'mouse') {
      setOrigin(pointFrom(e))
      return
    }
    const d = drag.current
    if (!d) return
    const rect = e.currentTarget.getBoundingClientRect()
    const dx = ((e.clientX - d.x) / rect.width) * 100
    const dy = ((e.clientY - d.y) / rect.height) * 100
    if (Math.abs(dx) + Math.abs(dy) > 1) d.moved = true
    setOrigin({ x: Math.min(100, Math.max(0, d.ox - dx)), y: Math.min(100, Math.max(0, d.oy - dy)) })
  }
  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    drag.current = null
    if (d?.moved) return
    if (!zoomed) setOrigin(pointFrom(e))
    setZoomed((z) => !z)
  }

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={`Fotos de ${title}`}
      inert={!open}
      className={cx(
        'layer fixed inset-0 z-[70] flex flex-col bg-ivory',
        open ? 'is-open visible opacity-100' : 'invisible opacity-0',
      )}
    >
      <div className="container-site flex h-14 shrink-0 items-center justify-between lg:h-16">
        <p className="eyebrow text-stone-ink" aria-live="polite">
          {index + 1} / {images.length}
        </p>
        <button type="button" className="icon-btn -mr-2.5" aria-label="Fechar fotos" onClick={onClose} data-autofocus>
          <Icon name="close" size={22} />
        </button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden">
        {open ? (
          <button
            type="button"
            className={cx('relative h-full w-full touch-none select-none', zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in')}
            aria-label={zoomed ? 'Diminuir zoom' : 'Ampliar foto'}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (drag.current = null)}
          >
            <img
              key={current.image.src}
              src={current.image.src}
              srcSet={current.image.srcSet || undefined}
              sizes="(min-width: 1024px) 70vw, 100vw"
              alt={current.alt}
              className="absolute inset-0 h-full w-full object-contain transition-transform duration-500 ease-elegant"
              style={{ transform: zoomed ? 'scale(2.4)' : 'scale(1)', transformOrigin: `${origin.x}% ${origin.y}%` }}
              draggable={false}
            />
          </button>
        ) : null}
        {images.length > 1 ? (
          <>
            <button
              type="button"
              className="icon-btn absolute top-1/2 left-3 -translate-y-1/2 bg-ivory/80 md:left-6"
              aria-label="Foto anterior"
              onClick={() => go(-1)}
            >
              <Icon name="arrowLeft" size={20} />
            </button>
            <button
              type="button"
              className="icon-btn absolute top-1/2 right-3 -translate-y-1/2 bg-ivory/80 md:right-6"
              aria-label="Próxima foto"
              onClick={() => go(1)}
            >
              <Icon name="arrowRight" size={20} />
            </button>
          </>
        ) : null}
      </div>
      <p className="container-site shrink-0 py-4 text-center text-sm text-stone-ink">Toque na foto para ampliar · arraste para mover</p>
    </div>
  )
}
