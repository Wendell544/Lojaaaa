import { type ReactNode, useRef, useState } from 'react'
import { cx } from '../../lib/cx'

interface SortableProps<T> {
  items: T[]
  getKey: (item: T) => string
  onChange: (items: T[]) => void
  /** chamado ao soltar (para salvar a nova ordem) */
  onDrop?: (items: T[]) => void
  render: (item: T, handle: ReactNode, index: number) => ReactNode
  itemLabel: (item: T) => string
  className?: string
  itemClassName?: string
}

function move<T>(list: T[], from: number, to: number) {
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

/**
 * Lista que se reordena arrastando pela alça (mouse ou dedo).
 * Pelo teclado: foque a alça e use as setas.
 */
export function Sortable<T>({ items, getKey, onChange, onDrop, render, itemLabel, className, itemClassName }: SortableProps<T>) {
  const [dragging, setDragging] = useState<string | null>(null)
  const latest = useRef(items)
  latest.current = items

  const callbacks = useRef({ onChange, onDrop, getKey })
  callbacks.current = { onChange, onDrop, getKey }

  /** Arraste acompanhado pela janela inteira: continua mesmo quando o item muda de lugar na página */
  const startDrag = (key: string) => {
    setDragging(key)
    const onMove = (e: PointerEvent) => {
      e.preventDefault()
      if (e.clientY < 90) window.scrollBy(0, -14)
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14)
      const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-sort-key]')
      const targetKey = target?.dataset.sortKey
      if (!targetKey || targetKey === key) return
      const { getKey: keyOf, onChange: change } = callbacks.current
      const list = latest.current
      const from = list.findIndex((i) => keyOf(i) === key)
      const to = list.findIndex((i) => keyOf(i) === targetKey)
      if (from >= 0 && to >= 0) {
        const next = move(list, from, to)
        latest.current = next
        change(next)
      }
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      setDragging(null)
      callbacks.current.onDrop?.(latest.current)
    }
    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  const handleFor = (item: T, index: number) => {
    const key = getKey(item)
    return (
      <button
        type="button"
        className="inline-flex h-11 w-9 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-stone hover:bg-sand hover:text-ink active:cursor-grabbing"
        aria-label={`Mover ${itemLabel(item)} (posição ${index + 1} de ${items.length}). Use as setas do teclado.`}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.preventDefault()
          startDrag(key)
        }}
        onKeyDown={(e) => {
          const dir = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : 0
          if (!dir) return
          e.preventDefault()
          const to = index + dir
          if (to < 0 || to >= items.length) return
          const next = move(items, index, to)
          onChange(next)
          onDrop?.(next)
          // mantém o foco na alça do item que mudou de lugar
          requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-sort-key="${CSS.escape(key)}"] [data-sort-handle]`)?.focus())
        }}
        data-sort-handle
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="6" r="1.6" />
          <circle cx="15" cy="6" r="1.6" />
          <circle cx="9" cy="12" r="1.6" />
          <circle cx="15" cy="12" r="1.6" />
          <circle cx="9" cy="18" r="1.6" />
          <circle cx="15" cy="18" r="1.6" />
        </svg>
      </button>
    )
  }

  return (
    <ul className={className}>
      {items.map((item, index) => {
        const key = getKey(item)
        return (
          <li
            key={key}
            data-sort-key={key}
            className={cx(itemClassName, 'transition-[opacity,box-shadow]', dragging === key && 'relative z-10 opacity-60 shadow-lg ring-2 ring-ink')}
          >
            {render(item, handleFor(item, index), index)}
          </li>
        )
      })}
    </ul>
  )
}

export { move as moveItem }
