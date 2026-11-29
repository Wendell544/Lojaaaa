import { type ReactNode, useRef } from 'react'
import { Sortable } from './Sortable'

/**
 * Lista de itens repetidos (depoimentos, horários, valores...):
 * adicionar, remover e arrastar para reordenar.
 */
export function RepeatList<T>({
  label,
  items,
  onChange,
  create,
  render,
  itemLabel,
  max,
  addLabel = 'Adicionar',
  hint,
}: {
  label: string
  items: T[]
  onChange: (items: T[]) => void
  create: () => T
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode
  itemLabel: (item: T, index: number) => string
  max?: number
  addLabel?: string
  hint?: string
}) {
  // chave estável por item (os itens não têm id)
  const keys = useRef(new WeakMap<object, string>())
  const keyOf = (item: T) => {
    const obj = item as unknown as object
    let key = keys.current.get(obj)
    if (!key) {
      key = Math.random().toString(36).slice(2)
      keys.current.set(obj, key)
    }
    return key
  }
  const full = max !== undefined && items.length >= max
  return (
    <fieldset>
      <legend className="a-label">{label}</legend>
      {hint ? <p className="a-hint -mt-1 mb-3">{hint}</p> : null}
      {items.length ? (
        <Sortable
          items={items}
          getKey={keyOf}
          onChange={onChange}
          itemLabel={(item) => itemLabel(item, items.indexOf(item))}
          className="space-y-3"
          itemClassName="rounded-lg border border-line bg-ivory"
          render={(item, handle, index) => (
            <div className="flex gap-2 p-3">
              <div className="flex flex-col items-center gap-1">
                {handle}
                <span className="text-[0.72rem] text-stone-ink">{index + 1}</span>
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                {render(
                  item,
                  (patch) => {
                    const next = { ...item, ...patch }
                    keys.current.set(next as unknown as object, keyOf(item))
                    onChange(items.map((i) => (i === item ? next : i)))
                  },
                  index,
                )}
              </div>
              <button
                type="button"
                aria-label={`Remover ${itemLabel(item, index)}`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-[#9b2c22] hover:bg-[#fbeeec]"
                onClick={() => onChange(items.filter((i) => i !== item))}
              >
                ✕
              </button>
            </div>
          )}
        />
      ) : null}
      <button type="button" className="a-btn a-btn-ghost mt-3" disabled={full} onClick={() => onChange([...items, create()])}>
        + {addLabel}
      </button>
      {full ? <p className="a-hint">Máximo de {max} itens.</p> : null}
    </fieldset>
  )
}
