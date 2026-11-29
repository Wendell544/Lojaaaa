/**
 * Plugin do Vite que transforma a pasta /content no módulo `virtual:content`.
 *
 * - Lê os JSON editados pelo painel (Decap CMS);
 * - converte Markdown em HTML;
 * - otimiza as fotos (ver scripts/images.ts);
 * - no `npm run dev`, recarrega a página quando algo em /content muda e serve /uploads.
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { basename, extname, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from '../src/config'
import { fetchSupabaseRows } from '../src/data/live'
import { contentFromRows } from '../src/data/rows'
import type { SiteContent } from '../src/data/types'
import { markdownToHtml } from '../src/lib/markdown'
import { IMAGE_RE, ImagePipeline } from './images'

const VIRTUAL_ID = 'virtual:content'
const RESOLVED_ID = '\0virtual:content'
const MARKDOWN_KEYS = new Set(['description', 'howToUse', 'ingredients', 'body'])

const toHtml = markdownToHtml

async function readJson<T>(file: string, fallback?: T): Promise<T> {
  if (!existsSync(file)) {
    if (fallback !== undefined) return fallback
    throw new Error(`[conteúdo] Arquivo obrigatório não encontrado: ${file}`)
  }
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T
  } catch (error) {
    throw new Error(`[conteúdo] JSON inválido em ${file}: ${(error as Error).message}`)
  }
}

type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

export async function loadContent(root: string, images: ImagePipeline): Promise<SiteContent> {
  const dir = resolve(root, 'content')

  const hydrate = async (value: Json): Promise<unknown> => {
    if (typeof value === 'string') {
      if (/^\/?uploads\/[^?#]+\.(mp4|webm|m4v|mov)$/i.test(value)) return images.file(value)
      return IMAGE_RE.test(value) || /^https?:\/\/\S+\.(jpe?g|png|webp|avif|gif|svg)(\?\S*)?$/i.test(value)
        ? images.image(value)
        : value
    }
    if (Array.isArray(value)) return Promise.all(value.map(hydrate))
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {}
      for (const [key, inner] of Object.entries(value)) {
        out[key] = await hydrate(inner)
        if (MARKDOWN_KEYS.has(key) && typeof inner === 'string' && inner.trim()) out[`${key}Html`] = toHtml(inner)
      }
      return out
    }
    return value
  }

  const settings = (name: string, fallback?: Json) => readJson<Json>(resolve(dir, 'settings', `${name}.json`), fallback)

  const [storeRaw, homeRaw, aboutRaw, contactRaw, categoriesRaw, orderRaw] = await Promise.all([
    settings('loja'),
    settings('home'),
    settings('sobre', { title: 'Sobre' }),
    settings('contato', { title: 'Contato' }),
    settings('categorias', { items: [] }),
    settings('ordem', { products: [] }),
  ])

  const productDir = resolve(dir, 'produtos')
  const productFiles = existsSync(productDir)
    ? (await readdir(productDir)).filter((f) => f.endsWith('.json')).sort()
    : []
  const productsRaw = await Promise.all(
    productFiles.map(async (file) => {
      const data = await readJson<Record<string, Json>>(resolve(productDir, file))
      return { ...data, slug: basename(file, '.json') } as Record<string, Json>
    }),
  )

  const store = (await hydrate(storeRaw)) as SiteContent['store']
  const home = (await hydrate(homeRaw)) as SiteContent['home']
  const categoriesList = ((categoriesRaw as { items?: Json[] }).items ?? []) as Record<string, Json>[]

  const categories = await Promise.all(
    categoriesList.map(async (c) => ({
      ...((await hydrate(c)) as object),
      shareImage: await images.share(c.image as string, `categoria-${c.slug}`),
    })),
  )

  const products = await Promise.all(
    productsRaw.map(async (p) => {
      const cover = ((p.images as { src?: string }[] | undefined) ?? [])[0]?.src
      return {
        ...((await hydrate(p)) as object),
        shareImage: await images.share(cover, `produto-${p.slug}`),
      }
    }),
  )

  const storeSeo = (storeRaw as { seo?: { image?: string } }).seo
  const heroImage = (homeRaw as { hero?: { image?: string } }).hero?.image
  store.shareImage = await images.share(storeSeo?.image || heroImage, 'loja')

  return {
    store,
    home,
    about: (await hydrate(aboutRaw)) as SiteContent['about'],
    contact: (await hydrate(contactRaw)) as SiteContent['contact'],
    categories: categories as SiteContent['categories'],
    products: products as SiteContent['products'],
    order: (((orderRaw as { products?: Json[] }).products ?? []) as Json[]).map((s) =>
      typeof s === 'string' ? s : String((s as { product?: string })?.product ?? ''),
    ),
    year: new Date().getFullYear(),
  }
}

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

export function contentPlugin(): Plugin {
  let root = process.cwd()
  let base = '/'
  let isBuild = false
  let isSsr = false

  return {
    name: 'loja:content',
    enforce: 'pre',

    configResolved(config) {
      root = config.root
      base = config.base
      isBuild = config.command === 'build'
      isSsr = Boolean(config.build.ssr)
    },

    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_ID
    },

    async load(id) {
      if (id !== RESOLVED_ID) return
      // Loja configurada no Supabase: o site é gerado com os dados de lá
      if (supabaseConfigured()) {
        try {
          const rows = await fetchSupabaseRows(SUPABASE_URL, SUPABASE_ANON_KEY)
          const fromSupabase = contentFromRows(rows)
          if (fromSupabase) {
            if (isBuild && !isSsr) this.info(`Supabase: ${fromSupabase.products.length} produtos, ${fromSupabase.categories.length} categorias`)
            return `export default ${JSON.stringify(fromSupabase)}`
          }
          this.warn('Supabase conectado, mas a loja ainda não tem dados. Usando o conteúdo de exemplo de /content.')
        } catch (error) {
          // Não derruba a publicação (ex.: tabelas ainda não criadas): publica com o conteúdo de exemplo
          this.warn(`Não foi possível ler o Supabase (${(error as Error).message.slice(0, 200)}). Usando o conteúdo de exemplo de /content.`)
        }
      }

      const images = new ImagePipeline({ root, base, mode: isBuild ? 'build' : 'dev' })
      const started = Date.now()
      const content = await loadContent(root, images)

      if (isBuild && !isSsr) {
        for (const file of images.files.values()) {
          this.emitFile({ type: 'asset', fileName: file.fileName, source: await readFile(file.path) })
        }
        this.info(`${content.products.length} produtos, ${images.files.size} imagens geradas em ${Date.now() - started} ms`)
      }
      return `export default ${JSON.stringify(content)}`
    },

    configureServer(server) {
      const contentDir = resolve(root, 'content')
      server.watcher.add(contentDir)
      const reload = (file: string) => {
        if (!file.startsWith(contentDir + sep)) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', reload)
      server.watcher.on('change', reload)
      server.watcher.on('unlink', reload)

      // /uploads/* → content/uploads/* (fotos originais durante o desenvolvimento)
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0])
        const prefix = `${base}uploads/`
        if (!url.startsWith(prefix)) return next()
        const file = resolve(contentDir, 'uploads', url.slice(prefix.length))
        if (!file.startsWith(resolve(contentDir, 'uploads') + sep) || !existsSync(file) || !statSync(file).isFile()) {
          return next()
        }
        res.setHeader('Content-Type', MIME[extname(file).toLowerCase()] ?? 'application/octet-stream')
        createReadStream(file).pipe(res)
      })
    },
  }
}
