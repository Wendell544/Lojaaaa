/**
 * "Impressão digital" dos dados da loja no Supabase.
 *
 * Muda sempre que algo é criado, alterado, escondido, reordenado ou excluído no painel
 * (o banco atualiza o `updated_at` de cada linha). Com ela o site descobre, logo ao abrir,
 * se o HTML publicado ainda tem os dados atuais — e assim nunca mostra uma versão antiga.
 *
 * ATENÇÃO: `contentVersion` precisa ser autocontida (não pode usar nada de fora dela):
 * o mesmo código é embutido no <head> do HTML por scripts/prerender.mjs e roda também em
 * scripts/verificar-versao.mjs (GitHub Actions).
 */

export interface VersionRow {
  key?: string
  slug?: string
  id?: string
  updated_at?: string | null
}

/** Consultas leves (só identificação + data da alteração) sobre as mesmas linhas que o site mostra */
export const VERSION_QUERIES = [
  'loja_settings?select=key,updated_at',
  'loja_categories?select=slug,updated_at',
  'loja_products?select=id,updated_at&hidden=eq.false',
] as const

export function contentVersion(settings: VersionRow[], categories: VersionRow[], products: VersionRow[]): string {
  const list = (rows: VersionRow[], field: 'key' | 'slug' | 'id') =>
    rows
      .map((row) => `${row[field]}@${row.updated_at || ''}`)
      .sort()
      .join(',')
  const text = `${list(settings, 'key')}|${list(categories, 'slug')}|${list(products, 'id')}`
  // FNV-1a (32 bits) + tamanho do texto
  let hash = 2166136261
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(36) + '-' + text.length.toString(36)
}
