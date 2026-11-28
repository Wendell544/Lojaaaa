import { Link } from 'react-router-dom'
import type { Category } from '../data/types'
import { cx } from '../lib/cx'
import { Icon } from './Icon'
import { Img } from './Img'
import { Reveal } from './Reveal'

/** Grade de categorias com fotos grandes; no computador, a coluna do meio desce (ritmo editorial) */
export function CategoryGrid({ categories, headingLevel: Heading = 'h3' }: { categories: Category[]; headingLevel?: 'h2' | 'h3' }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16 lg:pb-20">
      {categories.map((c, i) => (
        <Reveal as="li" key={c.slug} delay={(i % 3) * 90} className={cx(i % 3 === 1 && 'lg:translate-y-20')}>
          <Link to={`/categoria/${c.slug}`} className="group block">
            <Img
              image={c.image}
              alt=""
              ratio="4/5"
              sizes="(min-width: 1024px) 30vw, 46vw"
              className="rounded-[3px]"
              imgClassName="photo-zoom"
            />
            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <Heading className="font-serif text-[1.6rem] leading-none tracking-[0.02em] md:text-[2rem]">{c.name}</Heading>
                <p className="eyebrow mt-2.5 text-stone-ink">
                  {c.count} {c.count === 1 ? 'produto' : 'produtos'}
                </p>
              </div>
              <Icon
                name="arrowRight"
                size={20}
                className="mb-1 hidden shrink-0 -translate-x-2 opacity-0 transition-all duration-500 ease-elegant group-hover:translate-x-0 group-hover:opacity-100 md:block"
              />
            </div>
          </Link>
        </Reveal>
      ))}
    </ul>
  )
}
