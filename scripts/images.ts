/**
 * Pipeline de imagens do build.
 *
 * Para cada foto de /content/uploads:
 *  - gera versões WebP em vários tamanhos (srcset) — o navegador baixa só o necessário;
 *  - calcula a cor predominante (fundo exibido enquanto a foto carrega);
 *  - gera, quando pedido, a imagem de compartilhamento 1200×630 em JPEG (WhatsApp, Facebook...).
 *
 * Tudo fica em cache em .cache/images (pelo conteúdo do arquivo), então só fotos novas são processadas.
 */
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'
import sharp from 'sharp'
import type { ImageAsset } from '../src/data/types'

const VERSION = 'v2'
const WIDTHS = [400, 640, 960, 1280, 1600, 2000, 2560]
const DEFAULT_COLOR = '#EFE9E3'
export const IMAGE_RE = /^\/?uploads\/[^?#]+\.(jpe?g|png|webp|avif|gif|svg)$/i
const REMOTE_RE = /^https?:\/\/[^\s]+\.(jpe?g|png|webp|avif|gif|svg)(\?[^\s]*)?$/i

interface Meta {
  width: number
  height: number
  color: string
  widths: number[]
  passthrough: boolean
  ext: string
}

export interface EmittedFile {
  fileName: string
  path: string
}

function slugify(name: string) {
  return (
    name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'foto'
  )
}

/** Limita quantas imagens o sharp processa ao mesmo tempo */
function limiter(max: number) {
  let active = 0
  const queue: (() => void)[] = []
  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= max) await new Promise<void>((r) => queue.push(r))
    active++
    try {
      return await task()
    } finally {
      active--
      queue.shift()?.()
    }
  }
}

export class ImagePipeline {
  readonly files = new Map<string, EmittedFile>()
  readonly sources = new Set<string>()
  private readonly cacheDir: string
  private readonly memo = new Map<string, Promise<{ hash: string; meta: Meta; abs: string } | null>>()
  private readonly limit = limiter(4)

  constructor(
    private readonly opts: { root: string; base: string; mode: 'dev' | 'build' },
  ) {
    this.cacheDir = resolve(opts.root, '.cache/images')
  }

  private abs(publicPath: string) {
    return resolve(this.opts.root, 'content', publicPath.replace(/^\/+/, ''))
  }

  private url(path: string) {
    return `${this.opts.base}${path.replace(/^\/+/, '')}`
  }

  private analyze(publicPath: string) {
    let job = this.memo.get(publicPath)
    if (!job) {
      job = this.limit(() => this.analyzeNow(publicPath))
      this.memo.set(publicPath, job)
    }
    return job
  }

  private async analyzeNow(publicPath: string) {
    const abs = this.abs(publicPath)
    if (!existsSync(abs)) {
      console.warn(`\n[imagens] Arquivo não encontrado: ${publicPath} (ignorado)`)
      return null
    }
    this.sources.add(abs)
    const buf = await readFile(abs)
    const hash = createHash('sha1').update(VERSION).update(buf).digest('hex').slice(0, 10)
    const dir = resolve(this.cacheDir, hash)
    const metaFile = resolve(dir, 'meta.json')
    const ext = extname(abs).slice(1).toLowerCase()
    const passthrough = ext === 'svg' || ext === 'gif'

    let meta: Meta
    if (existsSync(metaFile)) {
      meta = JSON.parse(await readFile(metaFile, 'utf8')) as Meta
    } else {
      await mkdir(dir, { recursive: true })
      const info = await sharp(buf, { failOn: 'none' }).metadata()
      const rotated = (info.orientation ?? 1) >= 5
      const width = (rotated ? info.height : info.width) ?? 1200
      const height = (rotated ? info.width : info.height) ?? 1500
      let color = DEFAULT_COLOR
      try {
        const { dominant } = await sharp(buf, { failOn: 'none' }).rotate().resize(64).stats()
        color = '#' + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, '0')).join('')
      } catch {
        /* mantém a cor padrão */
      }
      meta = { width, height, color, widths: [], passthrough, ext }
      await writeFile(metaFile, JSON.stringify(meta))
    }

    if (this.opts.mode === 'build' && !passthrough && meta.widths.length === 0) {
      const max = Math.min(meta.width, 2560)
      const widths = WIDTHS.filter((w) => w < max)
      widths.push(max)
      for (const w of widths) {
        const out = resolve(dir, `${w}.webp`)
        if (!existsSync(out)) {
          await sharp(buf, { failOn: 'none' })
            .rotate()
            .resize({ width: w, withoutEnlargement: true })
            .webp({ quality: 78, effort: 5, smartSubsample: true })
            .toFile(out)
        }
      }
      meta = { ...meta, widths }
      await writeFile(metaFile, JSON.stringify(meta))
    }
    return { hash, meta, abs }
  }

  /** Converte "/uploads/foto.jpg" em um ImageAsset com srcset */
  async image(value: string): Promise<ImageAsset | null> {
    if (REMOTE_RE.test(value)) {
      return { src: value, srcSet: '', width: 1200, height: 1500, color: DEFAULT_COLOR }
    }
    const result = await this.analyze(value)
    if (!result) return null
    const { hash, meta, abs } = result
    const name = slugify(basename(abs, extname(abs)))

    if (this.opts.mode === 'dev') {
      return { src: this.url(value), srcSet: '', width: meta.width, height: meta.height, color: meta.color }
    }

    if (meta.passthrough) {
      const fileName = `img/${name}-${hash}.${meta.ext}`
      this.files.set(fileName, { fileName, path: abs })
      return { src: this.url(fileName), srcSet: '', width: meta.width, height: meta.height, color: meta.color }
    }

    const variants = meta.widths.map((w) => {
      const fileName = `img/${name}-${hash}-${w}.webp`
      this.files.set(fileName, { fileName, path: resolve(this.cacheDir, hash, `${w}.webp`) })
      return { w, url: this.url(fileName) }
    })
    const fallback = [...variants].reverse().find((v) => v.w <= 1280) ?? variants[0]
    return {
      src: fallback.url,
      srcSet: variants.map((v) => `${v.url} ${v.w}w`).join(', '),
      width: meta.width,
      height: meta.height,
      color: meta.color,
    }
  }

  /** Arquivos que não são fotos (ex.: vídeo da abertura): copiados como estão */
  async file(value: string): Promise<string> {
    const abs = this.abs(value)
    if (!existsSync(abs)) {
      console.warn(`\n[arquivos] Arquivo não encontrado: ${value} (ignorado)`)
      return ''
    }
    if (this.opts.mode === 'dev') return this.url(value)
    const buf = await readFile(abs)
    const hash = createHash('sha1').update(buf).digest('hex').slice(0, 10)
    const ext = extname(abs).toLowerCase()
    const fileName = `media/${slugify(basename(abs, ext))}-${hash}${ext}`
    this.files.set(fileName, { fileName, path: abs })
    return this.url(fileName)
  }

  /**
   * Imagem de compartilhamento 1200×630 (JPEG).
   * Fotos verticais ficam inteiras, centralizadas sobre a cor predominante; fotos largas são recortadas.
   */
  async share(value: string | undefined | null, key: string): Promise<string | undefined> {
    if (!value || !IMAGE_RE.test(value)) return undefined
    const result = await this.analyze(value)
    if (!result) return undefined
    const { hash, meta, abs } = result
    const fileName = `og/${key}.jpg`
    if (this.opts.mode === 'build') {
      const out = resolve(this.cacheDir, hash, 'og.jpg')
      if (!existsSync(out)) {
        await this.limit(async () => {
          const buf = await readFile(abs)
          const W = 1200
          const H = 630
          let pipeline: sharp.Sharp
          if (meta.width / meta.height >= 1.5) {
            pipeline = sharp(buf, { failOn: 'none' }).rotate().resize(W, H, { fit: 'cover', position: 'attention' })
          } else {
            const photo = await sharp(buf, { failOn: 'none' }).rotate().resize(W, H, { fit: 'inside' }).toBuffer()
            pipeline = sharp({ create: { width: W, height: H, channels: 3, background: meta.color } }).composite([
              { input: photo, gravity: 'centre' },
            ])
          }
          await pipeline.flatten({ background: meta.color }).jpeg({ quality: 82, mozjpeg: true }).toFile(out)
        })
      }
      this.files.set(fileName, { fileName, path: out })
    }
    return this.url(fileName)
  }
}
