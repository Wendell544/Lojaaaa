import { useCatalog } from '../data/catalog'
import { useScrolled } from '../hooks/useScrolled'
import { cx } from '../lib/cx'
import { whatsappUrl } from '../lib/whatsapp'
import { Icon } from './Icon'

/** Botão flutuante discreto de atendimento (aparece depois que a pessoa rola a página) */
export function WhatsAppFloat({ hidden }: { hidden?: boolean }) {
  const { store } = useCatalog()
  const scrolled = useScrolled(480)
  if (!store.whatsapp) return null
  const visible = scrolled && !hidden
  return (
    <a
      href={whatsappUrl(store.whatsapp, store.whatsappGeneralMessage ?? 'Olá!')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a loja no WhatsApp (abre em nova aba)"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      className={cx(
        'fixed right-4 bottom-4 z-30 inline-flex h-13 w-13 items-center justify-center rounded-full bg-ink text-ivory shadow-[0_8px_30px_-12px_rgba(31,31,31,0.5)] transition-[opacity,transform] duration-500 ease-elegant hover:bg-[#3a3836] md:right-6 md:bottom-6',
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0',
      )}
    >
      <Icon name="whatsapp" size={24} />
    </a>
  )
}
