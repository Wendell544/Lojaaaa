import { createClient, type User } from '@supabase/supabase-js'
import { SUPABASE_ANON_KEY, SUPABASE_BUCKET, SUPABASE_URL } from '../../config'
import type { CategoryRow, ContentRows, ProductRow, SettingRow } from '../../data/rows'
import type { StoredFile } from '../../data/storage'
import type { AdminUser, AuthEvent, Backend, NewProduct } from './types'

function toAdminUser(user: User | null | undefined): AdminUser | null {
  if (!user) return null
  return { email: user.email ?? '', isAdmin: user.app_metadata?.role === 'admin' }
}

function check<T = unknown>(result: { data?: unknown; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

/** Executa as promessas em pequenos grupos (evita centenas de pedidos ao mesmo tempo) */
async function inBatches<T>(items: T[], size: number, task: (item: T) => Promise<unknown>) {
  for (let i = 0; i < items.length; i += size) await Promise.all(items.slice(i, i + size).map(task))
}

export function createSupabaseBackend(): Backend {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'loja-admin-sessao' },
  })

  return {
    mode: 'supabase',
    compactImages: false,

    async getUser() {
      const { data } = await client.auth.getSession()
      return toAdminUser(data.session?.user)
    },

    async signIn(email, password) {
      const data = check<{ user: User }>(await client.auth.signInWithPassword({ email: email.trim(), password }))
      return toAdminUser(data.user)!
    },

    async signOut() {
      await client.auth.signOut()
    },

    async sendPasswordReset(email) {
      const redirectTo = `${window.location.origin}${window.location.pathname}`
      check(await client.auth.resetPasswordForEmail(email.trim(), { redirectTo }))
    },

    async updatePassword(password) {
      check(await client.auth.updateUser({ password }))
    },

    onAuthChange(callback) {
      const { data } = client.auth.onAuthStateChange((event, session) => {
        const map: Partial<Record<string, AuthEvent>> = {
          SIGNED_IN: 'SIGNED_IN',
          SIGNED_OUT: 'SIGNED_OUT',
          PASSWORD_RECOVERY: 'PASSWORD_RECOVERY',
        }
        const mapped = map[event]
        if (mapped) callback(mapped, toAdminUser(session?.user))
      })
      return () => data.subscription.unsubscribe()
    },

    async loadAll(): Promise<ContentRows> {
      const [settings, categories, products] = await Promise.all([
        client.from('loja_settings').select('*'),
        client.from('loja_categories').select('*').order('position'),
        client.from('loja_products').select('*').order('position').order('created_at', { ascending: false }),
      ])
      return {
        settings: check<SettingRow[]>(settings),
        categories: check<CategoryRow[]>(categories),
        products: check<ProductRow[]>(products),
      }
    },

    async saveProduct(row: NewProduct, id?: string) {
      const query = id ? client.from('loja_products').update(row).eq('id', id) : client.from('loja_products').insert(row)
      return check<ProductRow>(await query.select().single())
    },

    async deleteProduct(id) {
      check(await client.from('loja_products').delete().eq('id', id))
    },

    async setProductPositions(list) {
      await inBatches(list, 8, async ({ id, position }) => check(await client.from('loja_products').update({ position }).eq('id', id)))
    },

    async saveCategory(row, previousSlug) {
      const query = previousSlug
        ? client.from('loja_categories').update(row).eq('slug', previousSlug)
        : client.from('loja_categories').insert(row)
      return check<CategoryRow>(await query.select().single())
    },

    async deleteCategory(slug) {
      check(await client.from('loja_categories').delete().eq('slug', slug))
    },

    async setCategoryPositions(list) {
      await inBatches(list, 8, async ({ slug, position }) => check(await client.from('loja_categories').update({ position }).eq('slug', slug)))
    },

    async saveSetting(key, value) {
      return check<SettingRow>(await client.from('loja_settings').upsert({ key, value }).select().single())
    },

    async listFiles() {
      const bucket = client.storage.from(SUPABASE_BUCKET)
      const files: StoredFile[] = []
      const walk = async (folder: string) => {
        for (let offset = 0; ; offset += 1000) {
          const items = check<{ name: string; id: string | null; metadata: { size?: number } | null; created_at?: string | null }[]>(
            await bucket.list(folder, { limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }),
          )
          for (const item of items) {
            const path = folder ? `${folder}/${item.name}` : item.name
            if (item.id === null || !item.metadata) await walk(path)
            else if (item.name !== '.emptyFolderPlaceholder') files.push({ path, size: Number(item.metadata.size ?? 0), createdAt: item.created_at ?? '' })
          }
          if (items.length < 1000) break
        }
      }
      await walk('')
      return files
    },

    async removeFiles(paths, onProgress) {
      const bucket = client.storage.from(SUPABASE_BUCKET)
      for (let i = 0; i < paths.length; i += 100) {
        check(await bucket.remove(paths.slice(i, i + 100)))
        onProgress?.(Math.min(paths.length, i + 100), paths.length)
      }
    },

    async upload(path, file) {
      const bucket = client.storage.from(SUPABASE_BUCKET)
      check(await bucket.upload(path, file, { contentType: file.type || undefined, cacheControl: '31536000', upsert: true }))
      return bucket.getPublicUrl(path).data.publicUrl
    },

    async importRows(rows) {
      const categories = rows.categories.map((c, i) => ({ ...c, position: i, updated_at: undefined, updated_by: undefined }))
      check(await client.from('loja_categories').upsert(categories))
      check(await client.from('loja_settings').upsert(rows.settings.map(({ key, value }) => ({ key, value }))))
      const products = rows.products.map(({ id: _id, updated_at: _u, updated_by: _b, ...rest }) => rest)
      await inBatches(products, 10, async (p) => check(await client.from('loja_products').upsert(p, { onConflict: 'slug' })))
    },
  }
}
