/**
 * Fotos guardadas no Supabase Storage: quais estão em uso.
 *
 * Usado pelo painel (página "Fotos guardadas", para apagar as que não são mais usadas) e pela
 * publicação (scripts/prerender.mjs grava fotos-em-uso.json com as fotos que o site publicado usa).
 */

/** Trecho do endereço público de um arquivo do bucket: https://xxx.supabase.co/storage/v1/object/public/<bucket>/<caminho> */
export const storageMarker = (bucket: string) => `/storage/v1/object/public/${bucket}/`

/**
 * Caminhos (dentro do bucket) de todos os arquivos citados em qualquer texto de `value`
 * (linhas do banco, conteúdo do site...). Entende "srcSet" com vários endereços.
 */
export function storagePathsIn(value: unknown, bucket: string): Set<string> {
  const marker = storageMarker(bucket)
  const found = new Set<string>()
  const visit = (v: unknown) => {
    if (typeof v === 'string') {
      let at = v.indexOf(marker)
      while (at !== -1) {
        const start = at + marker.length
        const path = /^[^\s,"'()<>?#]+/.exec(v.slice(start))?.[0]
        if (path) {
          try {
            found.add(decodeURIComponent(path))
          } catch {
            found.add(path)
          }
        }
        at = v.indexOf(marker, start)
      }
    } else if (Array.isArray(v)) {
      v.forEach(visit)
    } else if (v && typeof v === 'object') {
      Object.values(v).forEach(visit)
    }
  }
  visit(value)
  return found
}

export interface StoredFile {
  /** caminho dentro do bucket, ex.: "produtos/abc123-960.webp" */
  path: string
  /** tamanho em bytes */
  size: number
  /** quando foi enviado (ISO) */
  createdAt: string
}

/** Fotos enviadas há menos que isso nunca são apagadas (ex.: produto sendo cadastrado agora) */
export const RECENT_UPLOAD_MS = 60 * 60 * 1000

/** Separa os arquivos guardados em: em uso, recentes (protegidos) e sem uso (podem ser apagados) */
export function classifyFiles(files: StoredFile[], used: Set<string>, now = Date.now()) {
  const inUse: StoredFile[] = []
  const recent: StoredFile[] = []
  const unused: StoredFile[] = []
  for (const file of files) {
    if (used.has(file.path)) inUse.push(file)
    else if (!file.createdAt || now - Date.parse(file.createdAt) < RECENT_UPLOAD_MS) recent.push(file)
    else unused.push(file)
  }
  return { inUse, recent, unused }
}

/** 1536000 → "1,5 MB" */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`
}
