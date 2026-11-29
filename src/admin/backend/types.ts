import type { CategoryRow, ContentRows, ProductRow, SettingKey, SettingRow } from '../../data/rows'
import type { StoredFile } from '../../data/storage'

export interface AdminUser {
  email: string
  isAdmin: boolean
}

export type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY'

export type NewProduct = Omit<ProductRow, 'id' | 'created_at' | 'updated_at' | 'updated_by'>

/** Tudo o que o painel precisa do "servidor" (Supabase ou modo demonstração) */
export interface Backend {
  mode: 'supabase' | 'demo'

  getUser(): Promise<AdminUser | null>
  signIn(email: string, password: string): Promise<AdminUser>
  signOut(): Promise<void>
  sendPasswordReset(email: string): Promise<void>
  updatePassword(password: string): Promise<void>
  onAuthChange(callback: (event: AuthEvent, user: AdminUser | null) => void): () => void

  loadAll(): Promise<ContentRows>
  saveProduct(row: NewProduct, id?: string): Promise<ProductRow>
  deleteProduct(id: string): Promise<void>
  setProductPositions(list: { id: string; position: number }[]): Promise<void>
  saveCategory(row: CategoryRow, previousSlug?: string): Promise<CategoryRow>
  deleteCategory(slug: string): Promise<void>
  setCategoryPositions(list: { slug: string; position: number }[]): Promise<void>
  saveSetting(key: SettingKey, value: Record<string, unknown>): Promise<SettingRow>

  /** Envia um arquivo e devolve o endereço público */
  upload(path: string, file: Blob): Promise<string>
  /** No modo demonstração as fotos ficam no navegador: elas são reduzidas para caber */
  compactImages: boolean

  /** Fotos guardadas (só com o Supabase): lista todos os arquivos do bucket */
  listFiles?(): Promise<StoredFile[]>
  /** Apaga arquivos do bucket (caminhos dentro do bucket) */
  removeFiles?(paths: string[], onProgress?: (done: number, total: number) => void): Promise<void>

  importRows(rows: ContentRows): Promise<void>
}

/** Mensagens de erro em português para a pessoa que usa o painel */
export function friendlyError(error: unknown): string {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error)
  if (/invalid login credentials/i.test(message)) return 'E-mail ou senha incorretos.'
  if (/email not confirmed/i.test(message)) return 'Confirme o e-mail antes de entrar (ou marque "Auto Confirm" ao criar o usuário).'
  if (/rate limit|too many/i.test(message)) return 'Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.'
  if (/duplicate key.*slug|products_slug_key|categories_pkey/i.test(message)) return 'Já existe um item com esse endereço. Mude o endereço (slug) e salve de novo.'
  if (/row-level security|permission denied|not authorized|403/i.test(message))
    return 'Seu usuário não tem permissão de administrador. Veja o passo "Criar o login" no README.'
  if (/JWT expired|session.*(missing|expired)/i.test(message)) return 'Sua sessão expirou. Entre novamente.'
  if (/Failed to fetch|NetworkError|Load failed/i.test(message)) return 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
  if (/quota|QuotaExceeded/i.test(message)) return 'O espaço do modo demonstração acabou. Use fotos menores ou conecte o Supabase.'
  if (/password should be|weak password/i.test(message)) return 'A senha precisa ter pelo menos 6 caracteres.'
  return message || 'Algo deu errado. Tente de novo.'
}
