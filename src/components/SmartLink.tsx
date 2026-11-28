import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface SmartLinkProps {
  to?: string
  className?: string
  children: ReactNode
  'aria-label'?: string
}

/** Link que funciona com endereços internos ("/categorias") e externos ("https://...") digitados no painel */
export function SmartLink({ to = '/', className, children, ...rest }: SmartLinkProps) {
  if (/^(https?:|mailto:|tel:)/.test(to)) {
    const external = to.startsWith('http')
    return (
      <a href={to} className={className} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    )
  }
  if (to.startsWith('#')) {
    return (
      <a href={to} className={className} {...rest}>
        {children}
      </a>
    )
  }
  return (
    <Link to={to.startsWith('/') ? to : `/${to}`} className={className} {...rest}>
      {children}
    </Link>
  )
}
