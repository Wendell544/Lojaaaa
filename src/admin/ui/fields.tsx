import { type ReactNode, useId, useState } from 'react'
import { cx } from '../../lib/cx'
import { parsePrice, priceText } from '../state'

/** Cartão de seção do formulário */
export function Section({ title, description, children, actions, id }: { title: string; description?: string; children: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section className="a-card" id={id} aria-labelledby={id ? `${id}-titulo` : undefined}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={id ? `${id}-titulo` : undefined} className="font-serif text-[1.6rem] leading-tight">
            {title}
          </h2>
          {description ? <p className="mt-1 text-[0.85rem] text-stone-ink">{description}</p> : null}
        </div>
        {actions}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  )
}

interface BaseProps {
  label: string
  hint?: ReactNode
  required?: boolean
  className?: string
}

function Label({ htmlFor, label, required }: { htmlFor: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="a-label">
      {label}
      {required ? <span className="text-[#9b2c22]"> *</span> : null}
    </label>
  )
}

export function TextField({
  label,
  hint,
  required,
  className,
  value,
  onChange,
  placeholder,
  type = 'text',
  maxLength,
  inputMode,
  autoComplete,
  prefix,
}: BaseProps & {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  maxLength?: number
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'url'
  autoComplete?: string
  prefix?: string
}) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <div className={cx(prefix && 'flex items-stretch')}>
        {prefix ? (
          <span className="inline-flex items-center rounded-l-md border border-r-0 border-line bg-sand px-3 text-[0.85rem] text-stone-ink">{prefix}</span>
        ) : null}
        <input
          id={id}
          type={type}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={cx('a-input', prefix && 'rounded-l-none')}
        />
      </div>
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

export function TextArea({ label, hint, required, className, value, onChange, rows = 3, placeholder, maxLength }: BaseProps & { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; maxLength?: number }) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <textarea id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} rows={rows} placeholder={placeholder} maxLength={maxLength} className="a-input resize-y py-2.5 leading-relaxed" />
      {hint ? <p className="a-hint">{hint}</p> : null}
      {maxLength ? (
        <p className="mt-1 text-right text-[0.72rem] text-stone-ink">
          {(value ?? '').length}/{maxLength}
        </p>
      ) : null}
    </div>
  )
}

/** Valor em reais: aceita "79,90" ou "79.90" */
export function PriceField({ label, hint, required, className, value, onChange }: BaseProps & { value: number | null; onChange: (v: number | null) => void }) {
  const id = useId()
  const [text, setText] = useState(priceText(value))
  const [focused, setFocused] = useState(false)
  const shown = focused ? text : priceText(value)
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <div className="flex items-stretch">
        <span className="inline-flex items-center rounded-l-md border border-r-0 border-line bg-sand px-3 text-[0.85rem] text-stone-ink">R$</span>
        <input
          id={id}
          inputMode="decimal"
          value={shown}
          placeholder="0,00"
          onFocus={() => {
            setText(priceText(value))
            setFocused(true)
          }}
          onBlur={() => setFocused(false)}
          onChange={(e) => {
            setText(e.target.value)
            onChange(parsePrice(e.target.value))
          }}
          className="a-input rounded-l-none tabular-nums"
        />
      </div>
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

export function Toggle({ label, hint, checked, onChange, className }: BaseProps & { checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId()
  return (
    <div className={cx('flex items-start justify-between gap-4', className)}>
      <div>
        <label htmlFor={id} className="text-[0.92rem] font-medium">
          {label}
        </label>
        {hint ? <p className="a-hint mt-0.5">{hint}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-ink' : 'bg-line')}
      >
        <span className={cx('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
      </button>
    </div>
  )
}

export function SelectField({ label, hint, required, className, value, onChange, options }: BaseProps & { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} label={label} required={required} />
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="a-input appearance-auto">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}

/** Botões lado a lado para escolher uma opção (ex.: Disponível / Esgotado) */
export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <fieldset>
      <legend className="a-label">{label}</legend>
      <div className="inline-flex w-full rounded-md border border-line bg-sand p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cx('min-h-10 flex-1 rounded px-3 text-[0.88rem] font-medium transition-colors', value === o.value ? 'bg-white text-ink shadow-sm' : 'text-stone-ink hover:text-ink')}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/** Lista de textos curtos (ex.: subcategorias): digite e aperte Enter */
export function ChipsField({ label, hint, value, onChange, placeholder }: BaseProps & { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const id = useId()
  const [text, setText] = useState('')
  const add = () => {
    const clean = text.trim()
    if (clean && !value.includes(clean)) onChange([...value, clean])
    setText('')
  }
  return (
    <div>
      <Label htmlFor={id} label={label} />
      <div className="flex flex-wrap gap-2">
        {value.map((v) => (
          <span key={v} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-line bg-sand pl-3 pr-1 text-[0.85rem]">
            {v}
            <button type="button" aria-label={`Remover ${v}`} className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-white" onClick={() => onChange(value.filter((x) => x !== v))}>
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          value={text}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add()
            }
          }}
          className="a-input"
        />
        <button type="button" className="a-btn a-btn-ghost shrink-0" onClick={add}>
          Adicionar
        </button>
      </div>
      {hint ? <p className="a-hint">{hint}</p> : null}
    </div>
  )
}
