import type { CSSProperties } from 'react'
import type { ImageAsset } from '../data/types'
import { cx } from '../lib/cx'

interface ImgProps {
  image?: ImageAsset | null
  alt: string
  /** proporção, ex.: "4/5" (padrão das fotos de produto) */
  ratio?: string
  /** quanto da largura da tela a foto ocupa — ajuda o navegador a baixar o tamanho certo */
  sizes?: string
  /** foto principal da página: carrega primeiro (melhora o LCP) */
  priority?: boolean
  className?: string
  imgClassName?: string
  style?: CSSProperties
}

/**
 * Foto responsiva em WebP, com carregamento sob demanda e a cor predominante
 * como fundo enquanto carrega (sem "pulos" de layout).
 */
export function Img({ image, alt, ratio, sizes = '100vw', priority, className, imgClassName, style }: ImgProps) {
  return (
    <div
      className={cx('relative overflow-hidden', className)}
      style={{ aspectRatio: ratio, backgroundColor: image?.color ?? 'var(--color-sand)', ...style }}
    >
      {image ? (
        <img
          // Foto trocada no painel = elemento novo: o navegador não mostra a foto antiga enquanto baixa a nova
          key={image.src}
          src={image.src}
          srcSet={image.srcSet || undefined}
          sizes={image.srcSet ? sizes : undefined}
          width={image.width}
          height={image.height}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : undefined}
          className={cx('absolute inset-0 h-full w-full object-cover', imgClassName)}
          draggable={false}
        />
      ) : null}
    </div>
  )
}
