/**
 * Pós-build: gera um HTML pronto para cada página (SEO e carregamento rápido no GitHub Pages).
 *
 *  dist/index.html, dist/novidades.html, dist/produto/<slug>.html ...
 *  dist/404.html      → abre qualquer rota desconhecida pelo próprio app
 *  dist/sitemap.xml e dist/robots.txt
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(import.meta.dirname, '..')
const dist = resolve(root, 'dist')
const ssrDir = resolve(root, 'dist-ssr')
const ssrEntry = ['entry-server.js', 'entry-server.mjs'].map((f) => resolve(ssrDir, f)).find(existsSync)
if (!ssrEntry) throw new Error('dist-ssr/entry-server.js não encontrado. Rode o build completo (npm run build).')

const { render, routes, basePath, siteUrl, productDates, liveCheck, contentVersion, publishedStoragePaths } = await import(pathToFileURL(ssrEntry).href)
const base = basePath.endsWith('/') ? basePath : `${basePath}/`
const site = siteUrl.replace(/\/+$/, '')

let template = await readFile(resolve(dist, 'index.html'), 'utf8')
// Remove o aviso de "publicação errada" (ele só serve para os arquivos-fonte)
template = template.replace(/\s*<!-- Este aviso[\s\S]*?<div id="aviso-publicacao"[\s\S]*?<\/div>\n/, '\n')

// ── Script do <head>: confere, logo ao abrir, se os dados publicados ainda são os atuais ──────────
// Se algo mudou no painel depois da publicação, a página fica escondida (fundo da loja + indicador
// discreto) até o app colocar os dados novos na tela: o visitante nunca vê a versão antiga trocando.
const check = liveCheck()
const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c')
let headScript
if (check.mode === 'supabase') {
  // A conta embutida no HTML precisa dar exatamente o mesmo resultado que a do build
  const embedded = new Function(`return (${check.versionSource})`)()
  const sample = [
    [{ key: 'loja', updated_at: '2026-01-01T10:00:00.123+00:00' }, { key: 'home', updated_at: null }],
    [{ slug: 'b', updated_at: '2026-01-02T10:00:00+00:00' }, { slug: 'a', updated_at: '2026-01-03T10:00:00+00:00' }],
    [{ id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479', updated_at: '2026-01-04T10:00:00+00:00' }],
  ]
  if (embedded(...sample) !== contentVersion(...sample)) throw new Error('A versão calculada no HTML difere da do build (src/data/version.ts).')

  const config = json({ u: check.url, k: check.key, v: check.version, q: check.queries })
  headScript = `<script>
      // Confere se a loja mudou no painel depois da publicação: a página só aparece com os dados atuais
      ;(function () {
        var d = document.documentElement, L = (window.__LOJA__ = ${config}), ok = false
        function mostrar() { if (!ok) { ok = true; d.classList.remove('carregando-dados') } }
        window.__lojaMostrar = mostrar
        try {
          d.classList.add('carregando-dados')
          setTimeout(mostrar, 5000)
          var versao = ${check.versionSource.replace(/<\/script/gi, '<\\/script')}
          var h = { apikey: L.k, Authorization: 'Bearer ' + L.k, Accept: 'application/json' }
          window.__lojaVersao = Promise.all(L.q.map(function (q) {
            return fetch(L.u + '/rest/v1/' + q, { headers: h, cache: 'no-store' }).then(function (r) {
              if (!r.ok) throw new Error('HTTP ' + r.status)
              return r.json()
            })
          })).then(function (r) {
            var v = versao(r[0], r[1], r[2])
            if (v === L.v) mostrar()
            return v
          }, function () {
            mostrar()
            return null
          })
        } catch (e) {
          mostrar()
        }
      })()
    </script>`
} else {
  headScript = `<script>
      // Modo demonstração com alterações feitas no painel deste navegador: aplica antes de mostrar
      ;(function () {
        var d = document.documentElement, ok = false
        window.__lojaMostrar = function () { if (!ok) { ok = true; d.classList.remove('carregando-dados') } }
        try {
          if (localStorage.getItem(${json(check.storageKey)})) {
            d.classList.add('carregando-dados')
            setTimeout(window.__lojaMostrar, 4000)
          }
        } catch (e) {}
      })()
    </script>`
}

// Pré-carrega as fontes usadas logo no início da página (evita "piscar" o texto)
const assets = readdirSync(resolve(dist, 'assets'))
const fonts = [
  assets.find((f) => /^jost-latin-wght-normal.*\.woff2$/.test(f)),
  assets.find((f) => /^cormorant-garamond-latin-300-normal.*\.woff2$/.test(f)),
].filter(Boolean)
const preload = fonts.map((f) => `<link rel="preload" href="${base}assets/${f}" as="font" type="font/woff2" crossorigin />`).join('\n    ')
template = template.replace('<!--app-head-->', `${headScript}\n    ${preload}\n    <!--app-head-->`)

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
const dates = productDates()
const urls = all
  .filter((r) => r !== '/busca')
  .map((route) => {
    const slug = route.startsWith('/produto/') ? route.slice('/produto/'.length) : null
    const date = slug && dates[slug] ? String(dates[slug]).slice(0, 10) : today
    const priority = route === '/' ? '1.0' : route.startsWith('/produto/') ? '0.8' : '0.6'
    return `  <url><loc>${site}${route === '/' ? '/' : route}</loc><lastmod>${date}</lastmod><priority>${priority}</priority></url>`
  })
await writeFile(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
)
await writeFile(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: ${base}admin/\n\nSitemap: ${site}/sitemap.xml\n`)

// versao.txt: versão dos dados desta publicação (o GitHub Actions compara com o Supabase e
// publica de novo quando algo muda no painel — .github/workflows/verificar.yml)
if (check.mode === 'supabase') {
  await writeFile(resolve(dist, 'versao.txt'), `${check.version}\n`)
  // fotos-em-uso.json: fotos que este HTML publicado usa (a limpeza do painel não apaga estas)
  await writeFile(resolve(dist, 'fotos-em-uso.json'), `${JSON.stringify({ version: check.version, paths: publishedStoragePaths() })}\n`)
}

await rm(ssrDir, { recursive: true, force: true })
await rm(resolve(root, 'node_modules/.loja'), { recursive: true, force: true })
console.log(
  `✓ ${count} páginas pré-renderizadas + 404.html, sitemap.xml e robots.txt (${site})` +
    (check.mode === 'supabase' ? ` — dados do Supabase, versão ${check.version || '(sem dados: o site busca ao abrir)'}` : ' — modo demonstração'),
)
