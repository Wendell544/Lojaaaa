import { cx } from '../lib/cx'
import { Icon } from './Icon'

interface SelectProps {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  className?: string
}

/** Seleção nativa (ótima no celular), com visual minimalista */
export function Select({ label, value, options, onChange, className }: SelectProps) {
  const id = `sel-${label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="eyebrow pointer-events-none absolute top-1.5 left-0 text-[0.6rem] text-stone-ink">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 w-full cursor-pointer appearance-none border-b border-line bg-transparent pt-4 pr-8 pb-1 text-[0.9rem] focus:border-ink focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" size={15} className="pointer-events-none absolute right-1 bottom-3" />
    </div>
  )
}
