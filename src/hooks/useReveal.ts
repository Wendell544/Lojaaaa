import { useEffect, useRef } from 'react'

let observer: IntersectionObserver | null = null

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer?.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    )
  }
  return observer
}

/** Faz o elemento aparecer suavemente quando entra na tela (classe .reveal em styles/index.css) */
export function useReveal<T extends Element>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-visible')
      return
    }
    const o = getObserver()
    o.observe(el)
    return () => o.unobserve(el)
  }, [])
  return ref
}
