/**
 * Descobre o "base" do Vite e a URL pública do site.
 *
 * - No GitHub Actions, GITHUB_REPOSITORY = "dono/repositorio" → base "/repositorio/".
 * - Repositório "dono.github.io" ou domínio próprio (public/CNAME) → base "/".
 * - BASE_PATH e SITE_URL (variáveis de ambiente) sempre têm prioridade.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')

function withSlashes(path: string) {
  const clean = path.trim().replace(/^\/+|\/+$/g, '')
  return clean ? `/${clean}/` : '/'
}

function customDomain(): string | null {
  const file = resolve(root, 'public/CNAME')
  if (!existsSync(file)) return null
  const domain = readFileSync(file, 'utf8').trim()
  return domain || null
}

function repoParts() {
  const full = process.env.GITHUB_REPOSITORY ?? ''
  const [owner, repo] = full.split('/')
  return owner && repo ? { owner, repo } : null
}

export function resolveBase(): string {
  if (process.env.BASE_PATH) return withSlashes(process.env.BASE_PATH)
  if (customDomain()) return '/'
  const parts = repoParts()
  if (!parts || parts.repo.toLowerCase().endsWith('.github.io')) return '/'
  return withSlashes(parts.repo)
}

export function resolveSiteUrl(base = resolveBase()): string {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '')
  const domain = customDomain()
  if (domain) return `https://${domain}`
  const parts = repoParts()
  if (parts) {
    const host = `${parts.owner.toLowerCase()}.github.io`
    return `https://${host}${base === '/' ? '' : base.replace(/\/$/, '')}`
  }
  return `http://localhost:4173${base === '/' ? '' : base.replace(/\/$/, '')}`
}
