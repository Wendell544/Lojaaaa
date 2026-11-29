import { useId, useRef, useState } from 'react'
import { cx } from '../../lib/cx'
import { markdownToHtml } from '../../lib/markdown'

type Tool = 'bold' | 'italic' | 'list' | 'numbered' | 'link' | 'heading'

const TOOLS: { id: Tool; label: string; text: string }[] = [
  { id: 'bold', label: 'Negrito', text: 'N' },
  { id: 'italic', label: 'Itálico', text: 'I' },
  { id: 'heading', label: 'Subtítulo', text: 'T' },
  { id: 'list', label: 'Lista', text: '•' },
  { id: 'numbered', label: 'Lista numerada', text: '1.' },
  { id: 'link', label: 'Link', text: '🔗' },
]

/**
 * Texto formatado: barra com negrito, itálico, listas e link,
 * e botão "Ver como fica" para conferir antes de salvar.
 */
export function MarkdownField({
  label,
  hint,
  value,
  onChange,
  rows = 6,
  tools = ['bold', 'italic', 'heading', 'list', 'numbered', 'link'],
}: {
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  rows?: number
  tools?: Tool[]
}) {
  const id = useId()
  const ref = useRef<HTMLTextAreaElement>(null)
  const [preview, setPreview] = useState(false)

  const apply = (tool: Tool) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: start, selectionEnd: end } = el
    const selected = value.slice(start, end)
    let insert = selected
    let cursorOffset = 0
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    switch (tool) {
      case 'bold':
        insert = `**${selected || 'texto em negrito'}**`
        break
      case 'italic':
        insert = `*${selected || 'texto em itálico'}*`
        break
      case 'link': {
        const url = window.prompt('Endereço do link (https://...)', 'https://')
        if (!url) return
        insert = `[${selected || 'texto do link'}](${url})`
        break
      }
      case 'heading':
      case 'list':
      case 'numbered': {
        const prefix = tool === 'heading' ? '## ' : tool === 'list' ? '- ' : '1. '
        const block = value.slice(lineStart, end) || (tool === 'heading' ? 'Subtítulo' : 'item')
        const lines = block.split('\n').map((l, i) => (tool === 'numbered' ? `${i + 1}. ` : prefix) + l.replace(/^(#+\s|-\s|\d+\.\s)/, ''))
        const next = value.slice(0, lineStart) + lines.join('\n') + value.slice(end)
        onChange(next)
        requestAnimationFrame(() => {
          el.focus()
          el.setSelectionRange(lineStart, lineStart + lines.join('\n').length)
        })
        return
      }
    }
    const next = value.slice(0, start) + insert + value.slice(end)
    onChange(next)
    cursorOffset = start + insert.length
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(cursorOffset, cursorOffset)
    })
  }

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between gap-2">
        <label htmlFor={id} className="a-label mb-0">
          {label}
        </label>
        <button type="button" className="text-[0.8rem] font-medium underline underline-offset-2" onClick={() => setPreview((p) => !p)} aria-pressed={preview}>
          {preview ? 'Voltar a editar' : 'Ver como fica'}
        </button>
      </div>
      <div className="overflow-hidden rounded-md border border-line bg-white focus-within:border-ink">
        <div className={cx('flex flex-wrap gap-1 border-b border-line bg-sand/60 p-1', preview && 'hidden')} role="toolbar" aria-label={`Formatação de ${label}`}>
          {TOOLS.filter((t) => tools.includes(t.id)).map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              aria-label={t.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => apply(t.id)}
              className={cx('inline-flex h-10 min-w-10 items-center justify-center rounded px-2 text-[0.9rem] hover:bg-white', t.id === 'bold' && 'font-bold', t.id === 'italic' && 'font-serif italic')}
            >
              {t.text}
            </button>
          ))}
        </div>
        {preview ? (
          <div className="prose-loja min-h-32 px-4 py-3" dangerouslySetInnerHTML={{ __html: markdownToHtml(value) || '<p style="opacity:.6">Sem texto.</p>' }} />
        ) : (
          <textarea
            id={id}
            ref={ref}
            value={value}
            rows={rows}
            onChange={(e) => onChange(e.target.value)}
            className="block w-full resize-y px-3 py-2.5 text-[0.95rem] leading-relaxed focus:outline-none"
          />
        )}
      </div>
      <p className="a-hint">{hint ?? 'Dica: selecione um trecho e toque em N para negrito. Linhas começando com “- ” viram lista.'}</p>
    </div>
  )
}
