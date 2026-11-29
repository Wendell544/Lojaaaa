import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabaseConfigured } from '../config'
import type { CategoryRow, ContentRows, ProductRow, SettingKey } from '../data/rows'
import { createDemoBackend } from './backend/demo'
import { createSupabaseBackend } from './backend/supabase'
import type { AdminUser, Backend, NewProduct } from './backend/types'

/* ---------------- Servidor ---------------- */

const backend: Backend = supabaseConfigured() ? createSupabaseBackend() : createDemoBackend()
export const useBackend = () => backend

/* ---------------- Login ---------------- */

type AuthStatus = 'loading' | 'signed-out' | 'recovery' | 'signed-in'

interface AuthState {
  status: AuthStatus
  user: AdminUser | null
  signOut: (reason?: string) => Promise<void>
  finishRecovery: () => void
  /** motivo da última saída (ex.: inatividade) */
  notice: string
  setNotice: (text: string) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AdminUser | null>(null)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let alive = true
    // Link do e-mail de recuperação: o Supabase avisa com o evento PASSWORD_RECOVERY
    const unsubscribe = backend.onAuthChange((event, nextUser) => {
      if (!alive) return
      if (event === 'PASSWORD_RECOVERY') {
        setUser(nextUser)
        setStatus('recovery')
      } else if (event === 'SIGNED_IN') {
        setUser(nextUser)
        setStatus((s) => (s === 'recovery' ? s : 'signed-in'))
      } else if (event === 'SIGNED_OUT') {
        setUser(null)
        setStatus('signed-out')
      }
    })
    backend
      .getUser()
      .then((u) => {
        if (!alive) return
        setUser(u)
        setStatus((s) => (s === 'recovery' ? s : u ? 'signed-in' : 'signed-out'))
      })
      .catch(() => alive && setStatus('signed-out'))
    return () => {
      alive = false
      unsubscribe()
    }
  }, [])

  const signOut = useCallback(async (reason?: string) => {
    if (reason) setNotice(reason)
    await backend.signOut().catch(() => undefined)
    setUser(null)
    setStatus('signed-out')
  }, [])

  const finishRecovery = useCallback(() => setStatus(user ? 'signed-in' : 'signed-out'), [user])

  const value = useMemo(
    () => ({ status, user, signOut, finishRecovery, notice, setNotice }),
    [status, user, signOut, finishRecovery, notice],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fora do AuthProvider')
  return ctx
}

/* ---------------- Dados da loja ---------------- */

interface DataState {
  rows: ContentRows | null
  loading: boolean
  error: string
  reload: () => Promise<void>
  saveProduct: (row: NewProduct, id?: string) => Promise<ProductRow>
  deleteProduct: (id: string) => Promise<void>
  reorderProducts: (ids: string[]) => Promise<void>
  saveCategory: (row: CategoryRow, previousSlug?: string) => Promise<CategoryRow>
  deleteCategory: (slug: string) => Promise<void>
  reorderCategories: (slugs: string[]) => Promise<void>
  saveSetting: (key: SettingKey, value: Record<string, unknown>) => Promise<void>
  importRows: (rows: ContentRows) => Promise<void>
  setting: <T = Record<string, unknown>>(key: SettingKey) => T | undefined
}

const DataContext = createContext<DataState | null>(null)

export function DataProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<ContentRows | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const reload = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows(await backend.loadAll())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
  }, [reload])

  const update = (fn: (r: ContentRows) => ContentRows) => setRows((r) => (r ? fn(r) : r))

  const value = useMemo<DataState>(
    () => ({
      rows,
      loading,
      error,
      reload,
      async saveProduct(row, id) {
        const saved = await backend.saveProduct(row, id)
        update((r) => ({ ...r, products: id ? r.products.map((p) => (p.id === id ? saved : p)) : [...r.products, saved] }))
        return saved
      },
      async deleteProduct(id) {
        await backend.deleteProduct(id)
        update((r) => ({ ...r, products: r.products.filter((p) => p.id !== id) }))
      },
      async reorderProducts(ids) {
        const list = ids.map((id, position) => ({ id, position }))
        update((r) => ({ ...r, products: r.products.map((p) => ({ ...p, position: ids.indexOf(p.id) >= 0 ? ids.indexOf(p.id) : p.position })) }))
        await backend.setProductPositions(list)
      },
      async saveCategory(row, previousSlug) {
        const saved = await backend.saveCategory(row, previousSlug)
        update((r) => ({
          ...r,
          categories: previousSlug ? r.categories.map((c) => (c.slug === previousSlug ? saved : c)) : [...r.categories, saved],
          products:
            previousSlug && previousSlug !== saved.slug
              ? r.products.map((p) => (p.category === previousSlug ? { ...p, category: saved.slug } : p))
              : r.products,
        }))
        return saved
      },
      async deleteCategory(slug) {
        await backend.deleteCategory(slug)
        update((r) => ({
          ...r,
          categories: r.categories.filter((c) => c.slug !== slug),
          products: r.products.map((p) => (p.category === slug ? { ...p, category: null } : p)),
        }))
      },
      async reorderCategories(slugs) {
        update((r) => ({ ...r, categories: r.categories.map((c) => ({ ...c, position: slugs.indexOf(c.slug) })) }))
        await backend.setCategoryPositions(slugs.map((slug, position) => ({ slug, position })))
      },
      async saveSetting(key, value) {
        const saved = await backend.saveSetting(key, value)
        update((r) => ({ ...r, settings: [...r.settings.filter((s) => s.key !== key), saved] }))
      },
      async importRows(next) {
        await backend.importRows(next)
        await reload()
      },
      setting<T>(key: SettingKey) {
        return rows?.settings.find((s) => s.key === key)?.value as T | undefined
      },
    }),
    [rows, loading, error, reload],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData fora do DataProvider')
  return ctx
}

/* ---------------- Utilidades ---------------- */

export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** "79,90" → 79.9 */
export function parsePrice(text: string): number | null {
  const clean = text.replace(/[^\d,.-]/g, '')
  if (!clean) return null
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean
  const value = Number(normalized)
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null
}

export function priceText(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') return ''
  return Number(value).toFixed(2).replace('.', ',')
}

/** Endereço do site (a pasta acima de /admin/) */
export const siteUrl = () => new URL('../', window.location.href).href
