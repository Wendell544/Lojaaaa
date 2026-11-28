import { type RefObject, useEffect } from 'react'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Mantém o foco do teclado dentro de uma janela (menu, busca, galeria),
 * fecha com Esc e devolve o foco para onde estava ao fechar.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, onEscape?: () => void) {
  useEffect(() => {
    if (!active) return
    const container = ref.current
    if (!container) return
    const previous = document.activeElement as HTMLElement | null

    const focusables = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement)

    // Foca o primeiro campo assim que a janela estiver visível (tenta por alguns quadros)
    let frame = 0
    let tries = 0
    const focusInitial = () => {
      const initial = container.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0]
      initial?.focus({ preventScroll: true })
      if (document.activeElement !== initial && tries++ < 20) frame = window.requestAnimationFrame(focusInitial)
    }
    frame = window.requestAnimationFrame(focusInitial)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onEscape?.()
        return
      }
      if (event.key !== 'Tab') return
      const list = focusables()
      if (!list.length) return
      const first = list[0]
      const last = list[list.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKey)
      previous?.focus?.({ preventScroll: true })
    }
  }, [ref, active, onEscape])
}
