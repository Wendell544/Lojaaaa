import type { ElementType, ReactNode } from 'react'
import { useReveal } from '../hooks/useReveal'
import { cx } from '../lib/cx'

interface RevealProps {
  as?: ElementType
  delay?: number
  className?: string
  children: ReactNode
  id?: string
}

/** Conteúdo que surge suavemente (fade + leve subida) ao entrar na tela */
export function Reveal({ as: Tag = 'div', delay = 0, className, children, id }: RevealProps) {
  const ref = useReveal<HTMLElement>()
  return (
    <Tag
      ref={ref}
      id={id}
      className={cx('reveal', className)}
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  )
}
