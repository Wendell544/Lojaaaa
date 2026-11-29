import { useState } from 'react'
import { useCatalog } from '../data/catalog'
import { whatsappUrl } from '../lib/whatsapp'
import { Icon } from './Icon'

type Status = { type: 'idle' | 'sending' | 'success' | 'error'; message?: string }

/**
 * Formulário de contato.
 * - Se "Endereço do formulário" estiver preenchido no painel (ex.: Formspree), envia por lá.
 * - Senão, abre o WhatsApp da loja com a mensagem já escrita.
 */
export function ContactForm() {
  const { contactPage, store } = useCatalog()
  const [status, setStatus] = useState<Status>({ type: 'idle' })
  const endpoint = store.formEndpoint?.trim()

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('nome') ?? '').trim()
    const contact = String(data.get('contato') ?? '').trim()
    const message = String(data.get('mensagem') ?? '').trim()
    if (!name || !contact || !message) {
      setStatus({ type: 'error', message: 'Preencha nome, contato e mensagem.' })
      return
    }

    if (!endpoint) {
      const text = `Olá! Meu nome é ${name} (${contact}).\n\n${message}`
      window.open(whatsappUrl(store.whatsapp, text), '_blank', 'noopener,noreferrer')
      setStatus({ type: 'success', message: 'Abrimos o WhatsApp com a sua mensagem. É só tocar em enviar.' })
      form.reset()
      return
    }

    setStatus({ type: 'sending' })
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: data,
      })
      if (!response.ok) throw new Error(String(response.status))
      setStatus({ type: 'success', message: contactPage.successMessage || 'Mensagem enviada! Em breve entraremos em contato.' })
      form.reset()
    } catch {
      setStatus({ type: 'error', message: 'Não foi possível enviar agora. Tente novamente ou chame no WhatsApp.' })
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <div>
        <label htmlFor="contato-nome" className="eyebrow text-stone-ink">
          Nome
        </label>
        <input id="contato-nome" name="nome" required autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="contato-contato" className="eyebrow text-stone-ink">
          E-mail ou WhatsApp
        </label>
        <input id="contato-contato" name="contato" required autoComplete="email" className="field" />
      </div>
      <div>
        <label htmlFor="contato-mensagem" className="eyebrow text-stone-ink">
          Mensagem
        </label>
        <textarea id="contato-mensagem" name="mensagem" required rows={5} className="field resize-y" />
      </div>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={status.type === 'sending'}>
        {endpoint ? null : <Icon name="whatsapp" size={18} />}
        {status.type === 'sending' ? 'Enviando…' : endpoint ? 'Enviar mensagem' : 'Enviar pelo WhatsApp'}
      </button>
      <p
        role="status"
        aria-live="polite"
        className={status.type === 'error' ? 'text-sm text-ink' : 'text-sm text-stone-ink'}
      >
        {status.type === 'error' ? <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-nude align-middle" /> : null}
        {status.message}
      </p>
    </form>
  )
}
