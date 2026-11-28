import { useState } from 'react'
import { Icon } from '../Icon'

/** Compartilha pelo menu nativo do celular ou copia o link */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      /* a pessoa cancelou o compartilhamento */
    }
  }
  return (
    <button type="button" onClick={share} className="eyebrow link-line inline-flex min-h-11 items-center gap-2">
      <Icon name={copied ? 'check' : 'share'} size={16} />
      <span aria-live="polite">{copied ? 'Link copiado' : 'Compartilhar'}</span>
    </button>
  )
}
