/**
 * Usado pelo GitHub Actions a cada 15 minutos (.github/workflows/verificar.yml):
 * compara a versão atual dos dados no Supabase com a da última publicação (versao.txt do site)
 * e informa se é preciso publicar o site de novo.
 *
 *   node --experimental-strip-types scripts/verificar-versao.mjs
 *
 * Resultado: "mudou=true" ou "mudou=false" em $GITHUB_OUTPUT.
 */
import { appendFileSync } from 'node:fs'
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from '../src/config.ts'
import { VERSION_QUERIES, contentVersion } from '../src/data/version.ts'
import { resolveBase, resolveSiteUrl } from './site-env.ts'

function result(changed, reason) {
  console.log(`${changed ? 'Publicar de novo' : 'Nada a publicar'}: ${reason}`)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `mudou=${changed}\n`)
}

if (!supabaseConfigured()) {
  result(false, 'Supabase não configurado em src/config.ts (o site só muda com novos commits).')
  process.exit(0)
}

const url = SUPABASE_URL.trim().replace(/\/+$/, '')
const key = SUPABASE_ANON_KEY.trim()
const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }

let current
try {
  const rows = await Promise.all(
    VERSION_QUERIES.map(async (query) => {
      const response = await fetch(`${url}/rest/v1/${query}`, { headers, signal: AbortSignal.timeout(20_000) })
      if (!response.ok) throw new Error(`Supabase respondeu ${response.status} em ${query}: ${(await response.text()).slice(0, 200)}`)
      return response.json()
    }),
  )
  current = contentVersion(rows[0], rows[1], rows[2])
} catch (error) {
  // Supabase fora do ar ou tabelas ainda não criadas: tenta de novo na próxima verificação
  result(false, `não foi possível ler o Supabase agora (${error.message})`)
  process.exit(0)
}

const site = resolveSiteUrl(resolveBase())
let published = ''
try {
  const response = await fetch(`${site}/versao.txt?agora=${Date.now()}`, { signal: AbortSignal.timeout(20_000) })
  if (response.ok) published = (await response.text()).trim()
} catch {
  // site ainda não publicado
}

result(current !== published, `Supabase está na versão ${current}; o site publicado (${site}) está na ${published || '(nenhuma)'}.`)
