/**
 * Plugin do Vite que cria os módulos com o conteúdo da loja:
 *
 * - `virtual:content` → o conteúdo do site.
 *     · Com o Supabase configurado (src/config.ts): os dados de lá. Se a loja ainda estiver vazia ou o
 *       Supabase não responder, um conteúdo "vazio" (o site busca os dados ao abrir) — NUNCA os
 *       produtos de exemplo, para não aparecerem antes dos produtos reais.
 *     · Sem Supabase (modo demonstração): a loja de exemplo da pasta /content.
 * - `virtual:exemplo` → sempre a loja de exemplo de /content (painel: "Importar loja de exemplo").
 *
 * A loja de exemplo: lê os JSON, converte Markdown em HTML e otimiza as fotos (ver scripts/images.ts).
 * No `npm run dev`, recarrega a página quando algo em /content muda e serve /uploads.
 */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, resolve, sep } from 'node:path'
import type { Plugin, Rollup } from 'vite'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from '../src/config'
import { fetchSupabaseRows } from '../src/data/live'
import { contentFromRows, placeholderContent, rowsVersion } from '../src/data/rows'
import type { SiteContent } from '../src/data/types'
import { markdownToHtml } from '../src/lib/markdown'
import { IMAGE_RE, ImagePipeline } from './images'

const VIRTUAL_ID = 'virtual:content'
const RESOLVED_ID = '\0virtual:content'
const EXAMPLE_ID = 'virtual:exemplo'
const RESOLVED_EXAMPLE_ID = '\0virtual:exemplo'
const MARKDOWN_KEYS = new Set(['description', 'howToUse', 'ingredients', 'body'])

/**
 * Os dados lidos do Supabase no build do site ficam guardados aqui para a pré-renderização
 * (build SSR) usar exatamente os mesmos. Apagado no fim por scripts/prerender.mjs.
 */
export const SUPABASE_SNAPSHOT = 'node_modules/.loja/conteudo-supabase.json'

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

export async function loadContent(
  root: string,
  images: ImagePipeline,
  { shareImages = true }: { shareImages?: boolean } = {},
): Promise<SiteContent> {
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
  const share = (value: string | undefined | null, key: string) => (shareImages ? images.share(value, key) : undefined)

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
      shareImage: await share(c.image as string, `categoria-${c.slug}`),
    })),
  )

  const products = await Promise.all(
    productsRaw.map(async (p) => {
      const cover = ((p.images as { src?: string }[] | undefined) ?? [])[0]?.src
      return {
        ...((await hydrate(p)) as object),
        shareImage: await share(cover, `produto-${p.slug}`),
      }
    }),
  )

  const storeSeo = (storeRaw as { seo?: { image?: string } }).seo
  const heroImage = (homeRaw as { hero?: { image?: string } }).hero?.image
  store.shareImage = await share(storeSeo?.image || heroImage, 'loja')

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

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export function contentPlugin(): Plugin {
  let root = process.cwd()
  let base = '/'
  let isBuild = false
  let isSsr = false

  /** Avisos que também aparecem no resumo da publicação no GitHub Actions */
  const notice = (ctx: Rollup.PluginContext, message: string) => {
    ctx.warn(message)
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Dados da loja::${message.replace(/\r?\n/g, ' ')}`)
  }

  /** Loja de exemplo (/content), com as fotos otimizadas */
  const loadExample = async (ctx: Rollup.PluginContext, shareImages: boolean) => {
    const images = new ImagePipeline({ root, base, mode: isBuild ? 'build' : 'dev' })
    const started = Date.now()
    const content = await loadContent(root, images, { shareImages })
    if (isBuild && !isSsr) {
      for (const file of images.files.values()) {
        ctx.emitFile({ type: 'asset', fileName: file.fileName, source: await readFile(file.path) })
      }
      ctx.info(`Loja de exemplo: ${content.products.length} produtos, ${images.files.size} imagens geradas em ${Date.now() - started} ms`)
    }
    return content
  }

  /** Lê o Supabase (3 tentativas). Nunca devolve a loja de exemplo. */
  const readSupabase = async (ctx: Rollup.PluginContext): Promise<SiteContent> => {
    const year = new Date().getFullYear()
    let lastError: unknown
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const rows = await fetchSupabaseRows(SUPABASE_URL, SUPABASE_ANON_KEY, fetch, { timeoutMs: 20_000 })
        const content = contentFromRows(rows, year)
        if (content) {
          if (isBuild && !isSsr) {
            ctx.info(`Supabase: ${content.products.length} produtos, ${content.categories.length} categorias (versão ${content.version})`)
          }
          return content
        }
        if (isBuild && !isSsr) {
          notice(ctx, 'O Supabase respondeu, mas a loja ainda não foi configurada (painel → Configurações: nome e WhatsApp). Até lá o site mostra "Estamos preparando a loja".')
        }
        return placeholderContent(year, rowsVersion(rows))
      } catch (error) {
        lastError = error
        if (attempt < 3) await wait(attempt * 2000)
      }
    }
    if (isBuild && !isSsr) {
      const reason = String((lastError as Error)?.message ?? lastError).slice(0, 300)
      notice(ctx, `Não foi possível ler o Supabase (${reason}). O site foi publicado sem os dados e vai buscá-los direto do Supabase ao abrir.`)
    }
    return placeholderContent(year)
  }

  /** No build, o site e a pré-renderização usam a mesma leitura do Supabase */
  const supabaseContent = async (ctx: Rollup.PluginContext): Promise<SiteContent> => {
    const snapshot = resolve(root, SUPABASE_SNAPSHOT)
    if (isBuild && isSsr && existsSync(snapshot) && Date.now() - statSync(snapshot).mtimeMs < 30 * 60_000) {
      return JSON.parse(await readFile(snapshot, 'utf8')) as SiteContent
    }
    const content = await readSupabase(ctx)
    if (isBuild && !isSsr) {
      await mkdir(dirname(snapshot), { recursive: true })
      await writeFile(snapshot, JSON.stringify(content))
    }
    return content
  }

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
      if (id === EXAMPLE_ID) return RESOLVED_EXAMPLE_ID
    },

    async load(id) {
      if (id === RESOLVED_EXAMPLE_ID) {
        // Sem Supabase o site já usa a loja de exemplo: reaproveita o mesmo módulo
        if (!supabaseConfigured()) return `export { default } from '${VIRTUAL_ID}'`
        return `export default ${JSON.stringify(await loadExample(this, false))}`
      }
      if (id !== RESOLVED_ID) return
      const content = supabaseConfigured() ? await supabaseContent(this) : await loadExample(this, true)
      return `export default ${JSON.stringify(content)}`
    },

    configureServer(server) {
      const contentDir = resolve(root, 'content')
      server.watcher.add(contentDir)
      const reload = (file: string) => {
        if (!file.startsWith(contentDir + sep)) return
        for (const id of [RESOLVED_ID, RESOLVED_EXAMPLE_ID]) {
          const mod = server.moduleGraph.getModuleById(id)
          if (mod) server.moduleGraph.invalidateModule(mod)
        }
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
