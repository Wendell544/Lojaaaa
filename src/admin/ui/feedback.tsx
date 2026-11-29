import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { cx } from '../../lib/cx'

/* ---------------- Avisos (sucesso / erro) ---------------- */

interface Toast {
  id: number
  type: 'success' | 'error' | 'info'
  text: string
  action?: { label: string; onClick: () => void }
  sticky?: boolean
}

type ToastInput = Omit<Toast, 'id'>

const ToastContext = createContext<{ show: (t: ToastInput) => number; dismiss: (id: number) => void } | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const seq = useRef(0)
  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), [])
  const show = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current
      setToasts((list) => [...list.slice(-3), { ...t, id }])
      if (!t.sticky) window.setTimeout(() => dismiss(id), t.type === 'error' ? 9000 : 4500)
      return id
    },
    [dismiss],
  )
  return (
    <ToastContext.Provider value={{ show, dismiss }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className={cx(
              'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-lg px-4 py-3 text-[0.9rem] shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)]',
              t.type === 'error' ? 'bg-[#7f1d16] text-white' : 'bg-ink text-ivory',
            )}
          >
            <span aria-hidden="true" className="mt-0.5">
              {t.type === 'error' ? '⚠' : t.type === 'success' ? '✓' : 'ℹ'}
            </span>
            <span className="flex-1">{t.text}</span>
            {t.action ? (
              <button
                type="button"
                className="shrink-0 rounded-md bg-white/15 px-3 py-1 font-medium hover:bg-white/25"
                onClick={() => {
                  t.action!.onClick()
                  dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            ) : null}
            <button type="button" aria-label="Fechar aviso" className="-mr-1 shrink-0 px-1 opacity-70 hover:opacity-100" onClick={() => dismiss(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast fora do ToastProvider')
  return ctx
}

/* ---------------- Confirmação ---------------- */

interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  danger?: boolean
}

const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => setState({ ...options, resolve })), [])
  const close = useCallback(
    (value: boolean) => {
      state?.resolve(value)
      setState(null)
    },
    [state],
  )
  const onEscape = useCallback(() => close(false), [close])
  useFocusTrap(ref, !!state, onEscape)
  useEffect(() => {
    document.body.style.overflow = state ? 'hidden' : ''
  }, [state])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state ? (
        <div className="fixed inset-0 z-[95] flex items-end justify-center p-4 sm:items-center">
          <button type="button" aria-hidden="true" tabIndex={-1} className="absolute inset-0 cursor-default bg-ink/40" onClick={() => close(false)} />
          <div ref={ref} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
            <h2 id="confirm-title" className="font-serif text-2xl leading-tight">
              {state.title}
            </h2>
            {state.message ? <p className="mt-3 text-[0.92rem] text-stone-ink">{state.message}</p> : null}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => close(false)}>
                Cancelar
              </button>
              <button type="button" data-autofocus className={cx('a-btn', state.danger ? 'a-btn-danger-solid' : 'a-btn-primary')} onClick={() => close(true)}>
                {state.confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm fora do ConfirmProvider')
  return ctx
}
