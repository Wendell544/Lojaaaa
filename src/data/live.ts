/**
 * Busca o conteúdo atualizado da loja (Supabase ou modo demonstração).
 * O site abre com o conteúdo da última publicação e, em seguida, troca pelo mais recente.
 */
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigured } from '../config'
import type { CategoryRow, ContentRows, ProductRow, SettingRow } from './rows'

export const DEMO_STORAGE_KEY = 'vitrine-demo-v1'

export type LiveSource = 'supabase' | 'demo' | null

/** De onde vêm os dados atualizados neste navegador */
export function liveSource(): LiveSource {
  if (supabaseConfigured()) return 'supabase'
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(DEMO_STORAGE_KEY) ? 'demo' : null
  } catch {
    return null
  }
}

/** Lê as tabelas pela API REST do Supabase (sem biblioteca: deixa o site leve) */
export async function fetchSupabaseRows(
  url = SUPABASE_URL,
  key = SUPABASE_ANON_KEY,
  fetchImpl: typeof fetch = fetch,
): Promise<ContentRows> {
  const base = `${url.replace(/\/+$/, '')}/rest/v1`
  const headers = { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' }
  const get = async <T>(path: string): Promise<T> => {
    const response = await fetchImpl(`${base}/${path}`, { headers })
    if (!response.ok) throw new Error(`Supabase respondeu ${response.status} em ${path}: ${await response.text()}`)
    return (await response.json()) as T
  }
  const [settings, categories, products] = await Promise.all([
    get<SettingRow[]>('loja_settings?select=key,value'),
    get<CategoryRow[]>('loja_categories?select=*&order=position.asc'),
    get<ProductRow[]>('loja_products?select=*&hidden=eq.false&order=position.asc,created_at.desc'),
  ])
  return { settings, categories, products }
}

export function readDemoRows(): ContentRows | null {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ContentRows) : null
  } catch {
    return null
  }
}

export async function fetchLiveRows(): Promise<ContentRows | null> {
  const source = liveSource()
  if (source === 'supabase') return fetchSupabaseRows()
  if (source === 'demo') {
    const rows = readDemoRows()
    return rows ? { ...rows, products: rows.products.filter((p) => !p.hidden) } : null
  }
  return null
}
