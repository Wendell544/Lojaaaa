import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../lib/cx'
import { Icon } from './Icon'
import { Reveal } from './Reveal'

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  subtitle?: string
  link?: { to: string; label: string }
  align?: 'left' | 'center'
  as?: 'h1' | 'h2'
  children?: ReactNode
  id?: string
}

export function SectionHeading({ eyebrow, title, subtitle, link, align = 'left', as: Tag = 'h2', children, id }: SectionHeadingProps) {
  const centered = align === 'center'
  return (
    <Reveal
      className={cx(
        'mb-10 flex flex-col gap-6 md:mb-14',
        centered ? 'items-center text-center' : 'md:flex-row md:items-end md:justify-between',
      )}
    >
      <div className={cx('max-w-2xl', centered && 'mx-auto')}>
        {eyebrow ? <p className="eyebrow mb-4 text-stone-ink">{eyebrow}</p> : null}
        <Tag id={id} className="title-lg">
          {title}
        </Tag>
        {subtitle ? <p className="mt-4 text-stone-ink">{subtitle}</p> : null}
        {children}
      </div>
      {link ? (
        <Link to={link.to} className="eyebrow link-cta inline-flex shrink-0 items-center gap-2 self-start md:self-auto">
          {link.label}
          <Icon name="arrowRight" size={16} />
        </Link>
      ) : null}
    </Reveal>
  )
}
