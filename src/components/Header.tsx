import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useCatalog } from '../data/catalog'
import { useScrolled } from '../hooks/useScrolled'
import { cx } from '../lib/cx'
import { Icon } from './Icon'
import { Img } from './Img'
import { Logo } from './Logo'
import { MobileMenu } from './MobileMenu'
import { SearchDialog } from './SearchDialog'

const navClass = 'eyebrow link-line py-3 text-ink'

/** Cabeçalho fixo e fino: menu, logo centralizado, busca e Instagram */
export function Header() {
  const { categories, store } = useCatalog()
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [catsOpen, setCatsOpen] = useState(false)
  const scrolled = useScrolled()
  const location = useLocation()
  const catsButton = useRef<HTMLButtonElement>(null)
  const closeTimer = useRef<number>(undefined)

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setCatsOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!catsOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCatsOpen(false)
        catsButton.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [catsOpen])

  const openCats = () => {
    window.clearTimeout(closeTimer.current)
    setCatsOpen(true)
  }
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => setCatsOpen(false), 160)
  }
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])
  const instagram = store.social?.instagram

  return (
    <>
      <header
        className={cx(
          'fixed inset-x-0 top-0 z-40 border-b transition-colors duration-500',
          scrolled || catsOpen ? 'border-line bg-ivory/95 backdrop-blur-md' : 'border-transparent bg-ivory/85 backdrop-blur-sm',
        )}
        onMouseLeave={scheduleClose}
      >
        <div className="container-site grid h-14 grid-cols-[1fr_auto_1fr] items-center lg:h-16">
          <div className="flex items-center">
            <button
              type="button"
              className="icon-btn -ml-2.5 lg:hidden"
              aria-label="Abrir menu"
              aria-expanded={menuOpen}
              aria-controls="menu-celular"
              onClick={() => setMenuOpen(true)}
            >
              <Icon name="menu" size={22} />
            </button>
            <nav aria-label="Principal" className="hidden lg:block">
              <ul className="flex items-center gap-9">
                <li>
                  <NavLink to="/novidades" className={navClass}>
                    Novidades
                  </NavLink>
                </li>
                <li onMouseEnter={openCats}>
                  <button
                    ref={catsButton}
                    type="button"
                    className={cx(navClass, 'inline-flex items-center gap-1.5')}
                    aria-expanded={catsOpen}
                    aria-controls="menu-categorias"
                    aria-current={location.pathname.startsWith('/categoria') ? 'page' : undefined}
                    onClick={() => (catsOpen ? setCatsOpen(false) : openCats())}
                  >
                    Categorias
                    <Icon name="chevronDown" size={13} className={cx('transition-transform duration-300', catsOpen && 'rotate-180')} />
                  </button>
                </li>
                <li>
                  <NavLink to="/destaques" className={navClass}>
                    Destaques
                  </NavLink>
                </li>
              </ul>
            </nav>
          </div>

          <Link to="/" className="justify-self-center px-2 py-2" aria-label={`${store.name} — página inicial`}>
            <Logo />
          </Link>

          <div className="flex items-center justify-end gap-6">
            <nav aria-label="Institucional" className="hidden lg:block">
              <ul className="flex items-center gap-9">
                <li>
                  <NavLink to="/sobre" className={navClass}>
                    Sobre
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/contato" className={navClass}>
                    Contato
                  </NavLink>
                </li>
              </ul>
            </nav>
            <div className="-mr-2.5 flex items-center">
              <button
                type="button"
                className="icon-btn"
                aria-label="Buscar produtos"
                aria-expanded={searchOpen}
                aria-controls="busca"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="search" size={21} />
              </button>
              {instagram ? (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className="icon-btn" aria-label="Instagram (abre em nova aba)">
                  <Icon name="instagram" size={21} />
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Menu suspenso de categorias (computador) */}
        <div
          id="menu-categorias"
          className={cx(
            'layer absolute inset-x-0 top-full hidden border-b border-line bg-ivory lg:block',
            catsOpen ? 'is-open visible translate-y-0 opacity-100' : 'invisible -translate-y-2 opacity-0',
          )}
          onMouseEnter={openCats}
          inert={!catsOpen}
        >
          {catsOpen ? (
            <div className="container-site grid-12 py-10">
              <div className="col-span-3 flex flex-col justify-between">
                <div>
                  <p className="eyebrow mb-5 text-stone-ink">Categorias</p>
                  <ul className="space-y-1">
                    {categories.map((c) => (
                      <li key={c.slug}>
                        <Link to={`/categoria/${c.slug}`} className="link-line py-1.5 font-serif text-2xl">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link to="/categorias" className="eyebrow link-cta mt-8 inline-flex items-center gap-2 self-start">
                  Ver todas <Icon name="arrowRight" size={14} />
                </Link>
              </div>
              <ul className="col-span-9 grid grid-cols-6 gap-4">
                {categories.slice(0, 6).map((c) => (
                  <li key={c.slug}>
                    <Link to={`/categoria/${c.slug}`} className="group block" tabIndex={-1} aria-hidden="true">
                      <Img image={c.image} alt="" ratio="4/5" sizes="12vw" className="rounded-[3px]" imgClassName="photo-zoom" />
                      <span className="eyebrow mt-3 block text-stone-ink">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={closeMenu} />
      <SearchDialog open={searchOpen} onClose={closeSearch} />
    </>
  )
}
