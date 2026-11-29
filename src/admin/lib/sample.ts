import initialContent from 'virtual:content'
import { type ContentRows, rowsFromContent } from '../../data/rows'
import type { ImageAsset } from '../../data/types'
import type { Backend } from '../backend/types'
import { uploadImage, uploadShareImage } from './image'

const isAsset = (v: unknown): v is ImageAsset =>
  !!v && typeof v === 'object' && typeof (v as ImageAsset).src === 'string' && typeof (v as ImageAsset).srcSet === 'string'

/**
 * Prepara a loja de exemplo para o Supabase: as fotos de exemplo são copiadas para o
 * Storage (assim continuam funcionando mesmo depois que o site passar a usar só o Supabase).
 */
export async function sampleRowsForSupabase(backend: Backend, onProgress: (done: number, total: number) => void): Promise<ContentRows> {
  const origin = window.location.origin
  const rows = rowsFromContent(initialContent, (url) => (/^(https?:|data:)/.test(url) ? url : `${origin}${url}`))

  const found = new Map<string, ImageAsset>()
  const collect = (v: unknown) => {
    if (isAsset(v)) found.set(v.src, v)
    else if (Array.isArray(v)) v.forEach(collect)
    else if (v && typeof v === 'object') Object.values(v).forEach(collect)
  }
  collect(rows)

  const uploaded = new Map<string, ImageAsset>()
  let done = 0
  for (const [key, asset] of found) {
    onProgress(done, found.size)
    const largest = asset.srcSet.split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean).pop() ?? asset.src
    const blob = await (await fetch(largest)).blob()
    uploaded.set(key, await uploadImage(backend, blob, { widths: [480, 960, 1600], folder: 'exemplos' }))
    done++
  }
  onProgress(done, found.size)

  const swap = <T>(v: T): T => {
    if (isAsset(v)) return (uploaded.get(v.src) ?? v) as T
    if (Array.isArray(v)) return v.map(swap) as T
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)])) as T
    return v
  }
  const next = swap(rows)
  // imagens de compartilhamento ficam para quando cada produto for salvo; a da loja é gerada agora
  next.products = next.products.map((p) => ({ ...p, share_image: null }))
  next.categories = next.categories.map((c) => ({ ...c, share_image: null }))
  const store = next.settings.find((s) => s.key === 'loja')
  const home = next.settings.find((s) => s.key === 'home')?.value as { hero?: { image?: ImageAsset } } | undefined
  if (store) {
    const heroImage = home?.hero?.image
    store.value = { ...store.value, shareImage: heroImage ? await uploadShareImage(backend, heroImage, 'loja') : null }
  }
  return next
}
