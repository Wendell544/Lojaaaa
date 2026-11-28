/**
 * Pós-build: gera um HTML pronto para cada página (SEO e carregamento rápido no GitHub Pages).
 *
 *  dist/index.html, dist/novidades.html, dist/produto/<slug>.html ...
 *  dist/404.html      → abre qualquer rota desconhecida pelo próprio app
 *  dist/sitemap.xml e dist/robots.txt
 *  dist/admin/painel.json → números do "Painel inicial" do /admin
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const ssrDir = resolve(root, 'dist-ssr')
const ssrEntry = ['entry-server.js', 'entry-server.mjs'].map((f) => resolve(ssrDir, f)).find(existsSync)
if (!ssrEntry) throw new Error('dist-ssr/entry-server.js não encontrado. Rode o build completo (npm run build).')

const { render, routes, basePath, siteUrl } = await import(pathToFileURL(ssrEntry).href)
const base = basePath.endsWith('/') ? basePath : `${basePath}/`
const site = siteUrl.replace(/\/+$/, '')

let template = await readFile(resolve(dist, 'index.html'), 'utf8')
// Remove o aviso de "publicação errada" (ele só serve para os arquivos-fonte)
template = template.replace(/\s*<!-- Este aviso[\s\S]*?<div id="aviso-publicacao"[\s\S]*?<\/div>\n/, '\n')

// Pré-carrega as fontes usadas logo no início da página (evita "piscar" o texto)
const assets = readdirSync(resolve(dist, 'assets'))
const fonts = [
  assets.find((f) => /^jost-latin-wght-normal.*\.woff2$/.test(f)),
  assets.find((f) => /^cormorant-garamond-latin-300-normal.*\.woff2$/.test(f)),
].filter(Boolean)
const preload = fonts.map((f) => `<link rel="preload" href="${base}assets/${f}" as="font" type="font/woff2" crossorigin />`).join('\n    ')
template = template.replace('<!--app-head-->', `${preload}\n    <!--app-head-->`)

// O HTML já chega pronto: o JavaScript pode baixar depois das fontes e da foto principal
template = template
  .replace(/<script type="module" crossorigin src=/g, '<script type="module" crossorigin fetchpriority="low" src=')
  .replace(/<link rel="modulepreload" crossorigin href=/g, '<link rel="modulepreload" crossorigin fetchpriority="low" href=')

// CSS embutido no HTML: a página aparece sem esperar o download de mais um arquivo
template = template.replace(/<link rel="stylesheet" crossorigin href="([^"]+\.css)">/, (tag, href) => {
  const file = resolve(dist, href.slice(base.length))
  if (!existsSync(file)) return tag
  return `<style>${readFileSync(file, 'utf8').replace(/<\/style/gi, '<\\/style')}</style>`
})

const fileFor = (route) => (route === '/' ? 'index.html' : `${route.replace(/^\//, '')}.html`)
const routePath = (route) => (route === '/' ? base : `${base}${route.replace(/^\//, '')}`)

const all = routes()
let count = 0
for (const route of all) {
  const { html, head } = render(route, base)
  const page = template
    .replace('<!--app-head-->', head)
    .replace('<div id="root"><!--app-html--></div>', `<div id="root" data-route="${routePath(route)}">${html}</div>`)
  const out = resolve(dist, fileFor(route))
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, page)
  count++
}

// 404.html: o app abre a rota no navegador (mostra "Página não encontrada" quando não existe)
const notFound = render('/404', base)
await writeFile(
  resolve(dist, '404.html'),
  template.replace('<!--app-head-->', notFound.head).replace('<!--app-html-->', ''),
)

// sitemap.xml
const today = new Date().toISOString().slice(0, 10)
const productDates = new Map()
for (const file of readdirSync(resolve(root, 'content/produtos')).filter((f) => f.endsWith('.json'))) {
  try {
    const data = JSON.parse(readFileSync(resolve(root, 'content/produtos', file), 'utf8'))
    productDates.set(file.replace(/\.json$/, ''), data)
  } catch {
    /* JSON inválido já é avisado no build */
  }
}
const urls = all
  .filter((r) => r !== '/busca')
  .map((route) => {
    const slug = route.startsWith('/produto/') ? route.slice('/produto/'.length) : null
    const date = slug && productDates.get(slug)?.date ? String(productDates.get(slug).date).slice(0, 10) : today
    const priority = route === '/' ? '1.0' : route.startsWith('/produto/') ? '0.8' : '0.6'
    return `  <url><loc>${site}${route === '/' ? '/' : route}</loc><lastmod>${date}</lastmod><priority>${priority}</priority></url>`
  })
await writeFile(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
)
await writeFile(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: ${base}admin/\n\nSitemap: ${site}/sitemap.xml\n`)

// Números do Painel inicial do /admin
const products = [...productDates.entries()].map(([slug, p]) => ({ slug, ...p }))
const labels = {
  'content/settings/loja.json': 'Configurações da loja',
  'content/settings/home.json': 'Página inicial',
  'content/settings/categorias.json': 'Categorias',
  'content/settings/ordem.json': 'Ordem dos produtos',
  'content/settings/sobre.json': 'Página Sobre',
  'content/settings/contato.json': 'Página Contato',
  'content/settings/painel.json': 'Recados do painel',
}
const recent = []
try {
  const log = execFileSync(
    'git',
    ['log', '-n', '40', '--date=iso-strict', '--pretty=format:%x1e%an%x1f%ad%x1f%s', '--name-only', '--', 'content'],
    { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
  )
  const seen = new Set()
  for (const block of log.split('\x1e').filter(Boolean)) {
    const [header, ...files] = block.trim().split('\n')
    const [author, date, message] = header.split('\x1f')
    for (const file of files.filter(Boolean)) {
      if (seen.has(file) || file.startsWith('content/uploads/')) continue
      seen.add(file)
      const slug = file.match(/^content\/produtos\/(.+)\.json$/)?.[1]
      const product = slug ? productDates.get(slug) : null
      if (slug && !product) continue // produto excluído
      recent.push({
        title: product?.name ?? labels[file] ?? file,
        type: slug ? 'produto' : 'pagina',
        slug: slug ?? file.replace(/^content\/settings\/|\.json$/g, ''),
        date,
        author,
        message,
      })
      if (recent.length >= 12) break
    }
    if (recent.length >= 12) break
  }
} catch {
  /* sem histórico do git disponível */
}
await mkdir(resolve(dist, 'admin'), { recursive: true })
await writeFile(
  resolve(dist, 'admin/painel.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      siteUrl: `${site}/`,
      notes: (() => {
        try {
          return JSON.parse(readFileSync(resolve(root, 'content/settings/painel.json'), 'utf8')).notes ?? ''
        } catch {
          return ''
        }
      })(),
      totals: {
        products: products.length,
        visible: products.filter((p) => !p.hidden).length,
        soldOut: products.filter((p) => p.stock === 'soldout').length,
        hidden: products.filter((p) => p.hidden).length,
        isNew: products.filter((p) => p.isNew && !p.hidden).length,
        featured: products.filter((p) => p.featured && !p.hidden).length,
      },
      soldOut: products.filter((p) => p.stock === 'soldout').map((p) => ({ slug: p.slug, name: p.name })),
      recent,
    },
    null,
    2,
  ),
)

// Preenche o repositório e a URL do site no config.yml do painel, se ainda estiverem com o texto de exemplo
const configFile = resolve(dist, 'admin/config.yml')
if (existsSync(configFile)) {
  let config = await readFile(configFile, 'utf8')
  if (process.env.GITHUB_REPOSITORY) config = config.replaceAll('SEU-USUARIO/SEU-REPOSITORIO', process.env.GITHUB_REPOSITORY)
  config = config.replaceAll('https://SEU-SITE', site)
  await writeFile(configFile, config)
}

await rm(ssrDir, { recursive: true, force: true })
console.log(`✓ ${count} páginas pré-renderizadas + 404.html, sitemap.xml, robots.txt e admin/painel.json (${site})`)
