/**
 * Fotos tratadas no próprio navegador antes de enviar:
 * corrige a rotação do celular, recorta na proporção certa, gera tamanhos (srcset),
 * compacta em WebP (ou JPEG quando o navegador não sabe gerar WebP) e calcula a cor predominante.
 */
import type { ImageAsset } from '../../data/types'
import type { Backend } from '../backend/types'

export interface ImageRecipe {
  /** largura ÷ altura (ex.: 4/5). Sem valor: mantém a proporção original */
  ratio?: number
  /** larguras geradas */
  widths: number[]
  /** mantém transparência (logo) */
  keepAlpha?: boolean
  quality?: number
  /** pasta no Storage */
  folder: string
}

export const RECIPES = {
  product: { ratio: 4 / 5, widths: [480, 960, 1600], folder: 'produtos' },
  category: { ratio: 4 / 5, widths: [480, 960], folder: 'categorias' },
  heroDesktop: { widths: [960, 1600, 2400], folder: 'pagina-inicial' },
  heroMobile: { ratio: 9 / 16, widths: [720, 1200], folder: 'pagina-inicial' },
  square: { ratio: 1, widths: [400, 800], folder: 'instagram' },
  portrait: { ratio: 4 / 5, widths: [640, 1200], folder: 'paginas' },
  share: { widths: [1200, 2000], folder: 'compartilhar' },
  logo: { widths: [480], keepAlpha: true, folder: 'logo' },
} satisfies Record<string, ImageRecipe>

const ACCEPTED = /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i

async function loadBitmap(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' })
    } catch {
      /* tenta pelo <img> */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

let webpSupport: boolean | undefined
async function canEncodeWebp() {
  if (webpSupport !== undefined) return webpSupport
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.8))
  webpSupport = blob?.type === 'image/webp'
  return webpSupport
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível processar a foto.'))), type, quality),
  )
}

function dominantColor(source: CanvasImageSource) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 12
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(source, 0, 0, 12, 12)
  const data = ctx.getImageData(0, 0, 12, 12).data
  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    r += data[i]
    g += data[i + 1]
    b += data[i + 2]
    n++
  }
  if (!n) return '#efe9e3'
  const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

const uid = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 13)

export function isImageFile(file: File) {
  return ACCEPTED.test(file.type) || /\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name)
}

/** Trata e envia uma foto. Devolve o ImageAsset usado pelo site. */
export async function uploadImage(backend: Backend, file: Blob, recipe: ImageRecipe): Promise<ImageAsset> {
  const bitmap = await loadBitmap(file).catch(() => {
    throw new Error('Não foi possível abrir esta foto. Use JPG, PNG ou WebP.')
  })
  const sw = 'naturalWidth' in bitmap ? bitmap.naturalWidth : bitmap.width
  const sh = 'naturalHeight' in bitmap ? bitmap.naturalHeight : bitmap.height

  // recorte central na proporção pedida
  let cx = 0
  let cy = 0
  let cw = sw
  let ch = sh
  if (recipe.ratio) {
    if (sw / sh > recipe.ratio) {
      cw = Math.round(sh * recipe.ratio)
      cx = Math.round((sw - cw) / 2)
    } else {
      ch = Math.round(sw / recipe.ratio)
      cy = Math.round((sh - ch) / 2)
    }
  }

  const webp = await canEncodeWebp()
  const type = webp ? 'image/webp' : recipe.keepAlpha ? 'image/png' : 'image/jpeg'
  const ext = type.split('/')[1].replace('jpeg', 'jpg')
  const quality = recipe.quality ?? (backend.compactImages ? 0.72 : 0.82)

  let widths = recipe.widths.filter((w) => w <= cw)
  if (!widths.length) widths = [Math.min(cw, recipe.widths[0])]
  if (backend.compactImages) widths = [Math.min(widths[widths.length - 1], 900)]

  const id = uid()
  const variants: { width: number; height: number; url: string }[] = []
  for (const width of widths) {
    const height = Math.round(width * (ch / cw))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    if (!recipe.keepAlpha && type === 'image/jpeg') {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
    }
    ctx.drawImage(bitmap, cx, cy, cw, ch, 0, 0, width, height)
    const blob = await toBlob(canvas, type, quality)
    const url = await backend.upload(`${recipe.folder}/${id}-${width}.${ext}`, blob)
    variants.push({ width, height, url })
  }
  const color = dominantColor(bitmap)
  if ('close' in bitmap) bitmap.close()

  const largest = variants[variants.length - 1]
  const fallback = [...variants].reverse().find((v) => v.width <= 1280) ?? variants[0]
  return {
    src: fallback.url,
    srcSet: variants.length > 1 ? variants.map((v) => `${v.url} ${v.width}w`).join(', ') : '',
    width: largest.width,
    height: largest.height,
    color,
  }
}

/** Gera a imagem de compartilhamento 1200×630 (WhatsApp, Facebook) a partir de uma foto já enviada */
export async function uploadShareImage(backend: Backend, image: ImageAsset, name: string): Promise<string | null> {
  try {
    const largest =
      image.srcSet
        .split(',')
        .map((p) => p.trim().split(/\s+/)[0])
        .filter(Boolean)
        .pop() ?? image.src
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.src = largest
    await img.decode()
    const W = 1200
    const H = 630
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = image.color || '#efe9e3'
    ctx.fillRect(0, 0, W, H)
    const ratio = img.naturalWidth / img.naturalHeight
    if (ratio >= 1.5) {
      // foto larga: preenche tudo
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight)
      const w = img.naturalWidth * scale
      const h = img.naturalHeight * scale
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h)
    } else {
      // foto vertical: inteira, no centro, sobre a cor predominante
      const h = H
      const w = h * ratio
      ctx.drawImage(img, (W - w) / 2, 0, w, h)
    }
    const blob = await toBlob(canvas, 'image/jpeg', 0.84)
    return await backend.upload(`compartilhar/${name}-${uid()}.jpg`, blob)
  } catch (error) {
    console.warn('Imagem de compartilhamento não gerada', error)
    return null
  }
}

/** Arquivos que não são fotos (ex.: vídeo da abertura) */
export async function uploadFile(backend: Backend, file: File, folder: string) {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')
  return backend.upload(`${folder}/${uid()}.${ext}`, file)
}
