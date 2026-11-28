import type { VariantGroup } from '../../data/types'
import { cx } from '../../lib/cx'

interface VariantPickerProps {
  groups: VariantGroup[]
  selected: Record<string, string>
  onChange: (group: string, value: string) => void
}

/** Escolha de cor, tamanho e outras variações. Cores aparecem como bolinhas. */
export function VariantPicker({ groups, selected, onChange }: VariantPickerProps) {
  return (
    <div className="space-y-7">
      {groups.map((group) => {
        const swatches = group.options.every((o) => o.color)
        return (
          <fieldset key={group.name}>
            <legend className="eyebrow mb-3">
              {group.name}
              {selected[group.name] ? <span className="ml-2 font-normal normal-case tracking-normal text-stone-ink">{selected[group.name]}</span> : null}
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {group.options.map((option) => {
                const checked = selected[group.name] === option.label
                const id = `v-${group.name}-${option.label}`.replace(/\W+/g, '-')
                return (
                  <label
                    key={option.label}
                    htmlFor={id}
                    title={option.soldOut ? `${option.label} (esgotado)` : option.label}
                    className={cx(
                      'relative inline-flex cursor-pointer items-center justify-center transition-all duration-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-2',
                      swatches
                        ? cx('h-11 w-11 rounded-full p-1 ring-1', checked ? 'ring-ink' : 'ring-transparent hover:ring-line')
                        : cx(
                            'min-h-11 min-w-14 rounded-[3px] border px-4 text-sm',
                            checked ? 'border-ink bg-ink text-ivory' : 'border-line hover:border-ink',
                          ),
                      option.soldOut && 'cursor-not-allowed opacity-45',
                    )}
                  >
                    <input
                      id={id}
                      type="radio"
                      name={group.name}
                      value={option.label}
                      checked={checked}
                      disabled={option.soldOut}
                      onChange={() => onChange(group.name, option.label)}
                      className="sr-only"
                    />
                    {swatches ? (
                      <>
                        <span className="block h-full w-full rounded-full border border-ink/10" style={{ backgroundColor: option.color }} />
                        <span className="sr-only">{option.label}</span>
                      </>
                    ) : (
                      option.label
                    )}
                    {option.soldOut ? (
                      <span aria-hidden="true" className="absolute inset-0 m-auto h-px w-[70%] rotate-[-35deg] bg-ink/60" />
                    ) : null}
                    {option.soldOut ? <span className="sr-only"> (esgotado)</span> : null}
                  </label>
                )
              })}
            </div>
          </fieldset>
        )
      })}
    </div>
  )
}
