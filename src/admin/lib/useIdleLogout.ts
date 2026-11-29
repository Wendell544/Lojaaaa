import { useEffect, useRef } from 'react'

const KEY = 'loja-admin-ultima-atividade'

/**
 * Sai do painel depois de `minutes` minutos sem uso (vale para todas as abas abertas).
 * Avisa 1 minuto antes.
 */
export function useIdleLogout(minutes: number, onWarn: () => void, onTimeout: () => void, onActive: () => void) {
  const warned = useRef(false)
  const handlers = useRef({ onWarn, onTimeout, onActive })
  handlers.current = { onWarn, onTimeout, onActive }

  useEffect(() => {
    const limit = minutes * 60_000
    let lastWrite = 0
    const touch = () => {
      const now = Date.now()
      if (now - lastWrite < 5_000) return
      lastWrite = now
      try {
        window.localStorage.setItem(KEY, String(now))
      } catch {
        /* sem armazenamento: usa só a memória */
      }
      last = now
    }
    let last = Number(window.localStorage.getItem(KEY) || 0)
    // sessão esquecida aberta há muito tempo: sai na hora
    if (last && Date.now() - last > limit) {
      handlers.current.onTimeout()
      return
    }
    touch()
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true, capture: true }))
    const timer = window.setInterval(() => {
      // o horário salvo vale para todas as abas abertas; sem armazenamento, usa a memória
      let stored = 0
      try {
        stored = Number(window.localStorage.getItem(KEY) || 0)
      } catch {
        /* ignora */
      }
      const idle = Date.now() - (stored || last)
      if (idle >= limit) handlers.current.onTimeout()
      else if (idle >= limit - 60_000) {
        if (!warned.current) {
          warned.current = true
          handlers.current.onWarn()
        }
      } else if (warned.current) {
        warned.current = false
        handlers.current.onActive()
      }
    }, 5_000)
    return () => {
      events.forEach((e) => window.removeEventListener(e, touch, { capture: true }))
      window.clearInterval(timer)
    }
  }, [minutes])
}

/** Marca agora como "ativo" (botão "Continuar conectado") */
export function markActive() {
  try {
    window.localStorage.setItem(KEY, String(Date.now()))
  } catch {
    /* ignora */
  }
}
