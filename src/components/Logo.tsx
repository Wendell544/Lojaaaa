import { useCatalog } from '../data/catalog'
import { cx } from '../lib/cx'

/** Logo enviado no painel ou, se não houver, o nome da loja em tipografia serifada */
export function Logo({ className, large }: { className?: string; large?: boolean }) {
  const { store } = useCatalog()
  if (store.logo?.src) {
    return (
      <img
        key={store.logo.src}
        src={store.logo.src}
        alt={store.name}
        width={store.logo.width}
        height={store.logo.height}
        className={cx('w-auto object-contain', large ? 'h-12' : 'h-7 lg:h-8', className)}
      />
    )
  }
  return (
    <span
      className={cx(
        'font-serif font-light uppercase leading-none tracking-[0.32em]',
        large ? 'text-4xl' : 'text-[1.35rem] lg:text-[1.6rem]',
        className,
      )}
    >
      {store.name}
    </span>
  )
}
