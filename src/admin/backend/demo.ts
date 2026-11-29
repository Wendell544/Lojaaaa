/**
 * Modo demonstração: o painel funciona sem Supabase, salvando tudo neste navegador.
 * Ótimo para testar ou mostrar a loja. Login: qualquer e-mail com a senha "demo".
 * O site, aberto neste mesmo navegador, mostra as alterações.
 */
import exampleContent from 'virtual:exemplo'
import { DEMO_STORAGE_KEY } from '../../data/live'
import { type CategoryRow, type ContentRows, type ProductRow, rowsFromContent } from '../../data/rows'
import type { AdminUser, AuthEvent, Backend } from './types'

const USER_KEY = 'vitrine-demo-usuario'

function read(): ContentRows {
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY)
  if (raw) return JSON.parse(raw) as ContentRows
  const seeded = rowsFromContent(exampleContent)
  write(seeded)
  return seeded
}

function write(rows: ContentRows) {
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(rows))
}

const now = () => new Date().toISOString()

export function createDemoBackend(): Backend {
  const listeners = new Set<(event: AuthEvent, user: AdminUser | null) => void>()
  const currentUser = (): AdminUser | null => {
    const email = window.sessionStorage.getItem(USER_KEY)
    return email ? { email, isAdmin: true } : null
  }
  const stamp = <T extends object>(row: T) => ({ ...row, updated_at: now(), updated_by: currentUser()?.email ?? null })

  return {
    mode: 'demo',
    compactImages: true,

    async getUser() {
      return currentUser()
    },

    async signIn(email, password) {
      if (!email.includes('@')) throw new Error('Digite um e-mail válido.')
      if (password !== 'demo') throw new Error('No modo demonstração, a senha é "demo".')
      window.sessionStorage.setItem(USER_KEY, email.trim())
      const user = currentUser()!
      listeners.forEach((l) => l('SIGNED_IN', user))
      return user
    },

    async signOut() {
      window.sessionStorage.removeItem(USER_KEY)
      listeners.forEach((l) => l('SIGNED_OUT', null))
    },

    async sendPasswordReset() {
      // Não há e-mail no modo demonstração
    },

    async updatePassword() {},

    onAuthChange(callback) {
      listeners.add(callback)
      return () => listeners.delete(callback)
    },

    async loadAll() {
      return read()
    },

    async saveProduct(row, id) {
      const data = read()
      if (data.products.some((p) => p.slug === row.slug && p.id !== id)) throw new Error('duplicate key products_slug_key')
      let saved: ProductRow
      if (id) {
        const index = data.products.findIndex((p) => p.id === id)
        saved = stamp({ ...data.products[index], ...row, id })
        data.products[index] = saved
      } else {
        saved = stamp({ ...row, id: `demo-${crypto.randomUUID()}`, created_at: now() })
        data.products.push(saved)
      }
      write(data)
      return saved
    },

    async deleteProduct(id) {
      const data = read()
      data.products = data.products.filter((p) => p.id !== id)
      write(data)
    },

    async setProductPositions(list) {
      const data = read()
      const map = new Map(list.map((l) => [l.id, l.position]))
      data.products = data.products.map((p) => (map.has(p.id) ? { ...p, position: map.get(p.id)! } : p))
      write(data)
    },

    async saveCategory(row, previousSlug) {
      const data = read()
      const saved = stamp(row) as CategoryRow
      if (data.categories.some((c) => c.slug === row.slug && c.slug !== previousSlug)) throw new Error('duplicate key categories_pkey')
      if (previousSlug) {
        data.categories = data.categories.map((c) => (c.slug === previousSlug ? saved : c))
        if (previousSlug !== row.slug) {
          data.products = data.products.map((p) => (p.category === previousSlug ? { ...p, category: row.slug } : p))
        }
      } else {
        data.categories.push(saved)
      }
      write(data)
      return saved
    },

    async deleteCategory(slug) {
      const data = read()
      data.categories = data.categories.filter((c) => c.slug !== slug)
      data.products = data.products.map((p) => (p.category === slug ? { ...p, category: null } : p))
      write(data)
    },

    async setCategoryPositions(list) {
      const data = read()
      const map = new Map(list.map((l) => [l.slug, l.position]))
      data.categories = data.categories.map((c) => (map.has(c.slug) ? { ...c, position: map.get(c.slug)! } : c))
      write(data)
    },

    async saveSetting(key, value) {
      const data = read()
      const saved = stamp({ key, value })
      data.settings = [...data.settings.filter((s) => s.key !== key), saved]
      write(data)
      return saved
    },

    async upload(_path, file) {
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(file)
      })
    },

    async importRows(rows) {
      write(rows)
    },
  }
}

/** Volta o modo demonstração para os produtos de exemplo */
export function resetDemoData() {
  window.localStorage.removeItem(DEMO_STORAGE_KEY)
}
