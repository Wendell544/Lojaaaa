import { useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useCatalog } from '../data/catalog'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { useLockBodyScroll } from '../hooks/useLockBodyScroll'
import { cx } from '../lib/cx'
import { whatsappUrl } from '../lib/whatsapp'
import { Icon } from './Icon'
import { Logo } from './Logo'

const LINKS = [
  { to: '/novidades', label: 'Novidades' },
  { to: '/destaques', label: 'Destaques' },
  { to: '/sobre', label: 'Sobre' },
  { to: '/contato', label: 'Contato' },
]

/** Menu do celular em tela cheia */
export function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { categories, store } = useCatalog()
  const ref = useRef<HTMLDivElement>(null)
  const [catsOpen, setCatsOpen] = useState(false)
  useFocusTrap(ref, open, onClose)
  useLockBodyScroll(open)

  const item = (i: number) => ({
    className: cx('transition-[opacity,transform] duration-500 ease-elegant', open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'),
    style: { transitionDelay: open ? `${120 + i * 55}ms` : '0ms' },
  })
  const bigLink = 'block py-2 font-serif text-[2.35rem] font-light leading-tight tracking-[0.02em]'

  return (
    <div
      ref={ref}
      id="menu-celular"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
      className={cx(
        'layer fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ivory lg:hidden',
        open ? 'is-open visible opacity-100' : 'invisible opacity-0',
      )}
    >
      <div className="container-site grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-line">
        <button type="button" className="icon-btn -ml-2.5" aria-label="Fechar menu" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
        <Link to="/" className="px-2 py-2" aria-label={`${store.name} — página inicial`}>
          <Logo />
        </Link>
        <span />
      </div>

      <nav aria-label="Menu do celular" className="container-site flex-1 pt-8 pb-10">
        <ul>
          <li {...item(0)}>
            <NavLink to="/novidades" className={bigLink}>
              Novidades
            </NavLink>
          </li>
          <li {...item(1)}>
            <button
              type="button"
              className={cx(bigLink, 'flex w-full items-center justify-between text-left')}
              aria-expanded={catsOpen}
              aria-controls="menu-celular-categorias"
              onClick={() => setCatsOpen((v) => !v)}
            >
              Categorias
              <Icon name={catsOpen ? 'minus' : 'plus'} size={22} className="text-stone" />
            </button>
            <div
              id="menu-celular-categorias"
              className={cx('grid transition-[grid-template-rows] duration-500 ease-elegant', catsOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
            >
              <ul className="overflow-hidden" inert={!catsOpen}>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link to={`/categoria/${c.slug}`} className="eyebrow flex min-h-11 items-center pl-1 text-stone-ink">
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/categorias" className="eyebrow flex min-h-11 items-center gap-2 pl-1">
                    Ver todas <Icon name="arrowRight" size={14} />
                  </Link>
                </li>
              </ul>
            </div>
          </li>
          {LINKS.slice(1).map((l, i) => (
            <li key={l.to} {...item(i + 2)}>
              <NavLink to={l.to} className={bigLink}>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container-site shrink-0 border-t border-line py-6">
        <div {...item(6)}>
        <div className="flex flex-wrap gap-3">
          {store.whatsapp ? (
            <a
              href={whatsappUrl(store.whatsapp, store.whatsappGeneralMessage ?? 'Olá!')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary flex-1"
            >
              <Icon name="whatsapp" size={18} /> WhatsApp
            </a>
          ) : null}
          {store.social?.instagram ? (
            <a href={store.social.instagram} target="_blank" rel="noopener noreferrer" className="btn btn-outline flex-1">
              <Icon name="instagram" size={18} /> Instagram
            </a>
          ) : null}
        </div>
        {store.hours?.length ? (
          <p className="mt-5 text-sm text-stone-ink">
            {store.hours
              .slice(0, 2)
              .map((h) => `${h.days}: ${h.time}`)
              .join(' · ')}
          </p>
        ) : null}
        </div>
      </div>
    </div>
  )
}
