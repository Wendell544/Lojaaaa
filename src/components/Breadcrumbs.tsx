import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export interface Crumb {
  name: string
  path?: string
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Você está em" className="eyebrow text-stone-ink">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, i) => (
          <li key={`${item.name}-${i}`} className="flex items-center gap-2">
            {i > 0 ? <Icon name="arrowRight" size={11} className="opacity-60" /> : null}
            {item.path && i < items.length - 1 ? (
              <Link to={item.path} className="link-line py-2 hover:text-ink">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="py-2 text-ink">
                {item.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
