import { useCatalog } from '../data/catalog'
import { cx } from '../lib/cx'
import { Icon, type IconName } from './Icon'

const NETWORKS: { key: 'instagram' | 'tiktok' | 'facebook' | 'pinterest' | 'youtube'; label: string; icon: IconName }[] = [
  { key: 'instagram', label: 'Instagram', icon: 'instagram' },
  { key: 'tiktok', label: 'TikTok', icon: 'tiktok' },
  { key: 'facebook', label: 'Facebook', icon: 'facebook' },
  { key: 'pinterest', label: 'Pinterest', icon: 'pinterest' },
  { key: 'youtube', label: 'YouTube', icon: 'youtube' },
]

export function SocialLinks({ className }: { className?: string }) {
  const { store } = useCatalog()
  const links = NETWORKS.filter((n) => store.social?.[n.key])
  if (!links.length) return null
  return (
    <ul className={cx('flex items-center gap-1', className)}>
      {links.map((n) => (
        <li key={n.key}>
          <a
            href={store.social![n.key]}
            target="_blank"
            rel="noopener noreferrer"
            className="icon-btn"
            aria-label={`${n.label} (abre em nova aba)`}
          >
            <Icon name={n.icon} size={20} />
          </a>
        </li>
      ))}
    </ul>
  )
}
