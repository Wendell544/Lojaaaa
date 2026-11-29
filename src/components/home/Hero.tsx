import { useCatalog } from '../../data/catalog'
import { cx } from '../../lib/cx'
import { Img } from '../Img'
import { SmartLink } from '../SmartLink'

/** Abertura em tela cheia: foto (ou vídeo) editorial, título curto, subtítulo e botão */
export function Hero() {
  const { home } = useCatalog()
  const hero = home.hero
  const light = hero.textColor === 'claro'
  const delay = (ms: number) => ({ animationDelay: `${ms}ms` })
  return (
    <section aria-labelledby="abertura-titulo" className="relative h-[100svh] max-h-[1100px] min-h-[600px] w-full overflow-hidden bg-sand">
      {hero.video ? (
        <video
          key={hero.video}
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          muted
          loop
          playsInline
          poster={hero.image?.src}
          aria-hidden="true"
        >
          <source src={hero.video} />
        </video>
      ) : (
        <>
          <Img
            image={hero.image}
            alt={hero.imageAlt ?? ''}
            priority
            // A foto cobre a tela inteira: em telas em pé, a largura necessária é maior que a da tela
            sizes="(orientation: portrait) 150vh, 100vw"
            className={cx('absolute! inset-0', hero.imageMobile && 'hidden md:block')}
            imgClassName="object-[72%_50%] md:object-center"
          />
          {hero.imageMobile ? (
            <Img image={hero.imageMobile} alt={hero.imageAlt ?? ''} priority sizes="100vw" className="absolute! inset-0 md:hidden" />
          ) : null}
        </>
      )}

      {/* Véu suave para garantir a leitura do texto sobre qualquer foto */}
      <div
        aria-hidden="true"
        className={cx(
          'absolute inset-0',
          light
            ? 'bg-gradient-to-t from-ink/60 via-ink/15 to-transparent md:bg-gradient-to-r md:from-ink/55 md:via-ink/15'
            : 'bg-gradient-to-t from-ivory/85 via-ivory/25 to-transparent md:bg-gradient-to-r md:from-ivory/70 md:via-ivory/10',
        )}
      />

      <div className="container-site relative flex h-full items-end pb-20 md:items-center md:pb-0">
        <div className={cx('max-w-xl lg:max-w-2xl', light ? 'text-ivory' : 'text-ink')}>
          {hero.eyebrow ? (
            <p className="eyebrow mb-6 animate-[fade-up_900ms_var(--ease-elegant)_both]" style={delay(150)}>
              {hero.eyebrow}
            </p>
          ) : null}
          <h1 id="abertura-titulo" className="title-xl animate-[fade-up_1000ms_var(--ease-elegant)_both]" style={delay(250)}>
            {hero.title}
          </h1>
          {hero.subtitle ? (
            <p
              className={cx('mt-6 max-w-md text-[1.05rem] leading-relaxed animate-[fade-up_1000ms_var(--ease-elegant)_both]', light ? 'text-ivory/90' : 'text-ink/80')}
              style={delay(400)}
            >
              {hero.subtitle}
            </p>
          ) : null}
          {hero.ctaLabel ? (
            <div className="mt-10 animate-[fade-up_1000ms_var(--ease-elegant)_both]" style={delay(550)}>
              <SmartLink to={hero.ctaLink || '/categorias'} className={cx('btn', light ? 'btn-light' : 'btn-primary')}>
                {hero.ctaLabel}
              </SmartLink>
            </div>
          ) : null}
        </div>
      </div>

      <div aria-hidden="true" className="absolute bottom-0 left-1/2 hidden h-16 w-px -translate-x-1/2 overflow-hidden md:block">
        <span className={cx('block h-full w-full animate-[scroll-line_2.6s_var(--ease-elegant)_infinite]', light ? 'bg-ivory/70' : 'bg-ink/50')} />
      </div>
    </section>
  )
}
