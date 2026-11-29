import { describe, expect, it } from 'vitest'
import { classifyFiles, formatBytes, RECENT_UPLOAD_MS, storagePathsIn } from './storage'

const base = 'https://abc.supabase.co/storage/v1/object/public/loja-fotos/'

describe('storagePathsIn', () => {
  it('acha fotos em qualquer lugar das linhas, inclusive srcSet com vários tamanhos', () => {
    const rows = {
      settings: [{ key: 'home', value: { hero: { image: { src: `${base}pagina-inicial/a-1600.webp`, srcSet: `${base}pagina-inicial/a-960.webp 960w, ${base}pagina-inicial/a-1600.webp 1600w` } } } }],
      products: [{ images: [{ src: { src: `${base}produtos/b-960.webp`, srcSet: '' } }], share_image: `${base}compartilhar/produto-x-1.jpg` }],
      categories: [{ description_html: `<img src="${base}paginas/c%20d-640.webp">` }],
    }
    expect([...storagePathsIn(rows, 'loja-fotos')].sort()).toEqual([
      'compartilhar/produto-x-1.jpg',
      'pagina-inicial/a-1600.webp',
      'pagina-inicial/a-960.webp',
      'paginas/c d-640.webp',
      'produtos/b-960.webp',
    ])
  })

  it('ignora fotos de outro bucket e endereços externos', () => {
    const value = ['https://abc.supabase.co/storage/v1/object/public/outro/x.webp', 'https://exemplo.com/foto.jpg']
    expect(storagePathsIn(value, 'loja-fotos').size).toBe(0)
  })
})

describe('classifyFiles', () => {
  const now = Date.parse('2026-11-29T12:00:00Z')
  const old = new Date(now - 2 * RECENT_UPLOAD_MS).toISOString()
  const fresh = new Date(now - 60_000).toISOString()
  const files = [
    { path: 'produtos/usada-960.webp', size: 100, createdAt: old },
    { path: 'produtos/antiga-960.webp', size: 200, createdAt: old },
    { path: 'produtos/agora-960.webp', size: 300, createdAt: fresh },
  ]

  it('só deixa apagar as fotos sem uso e que não são recentes', () => {
    const { inUse, recent, unused } = classifyFiles(files, new Set(['produtos/usada-960.webp']), now)
    expect(inUse.map((f) => f.path)).toEqual(['produtos/usada-960.webp'])
    expect(recent.map((f) => f.path)).toEqual(['produtos/agora-960.webp'])
    expect(unused.map((f) => f.path)).toEqual(['produtos/antiga-960.webp'])
  })

  it('formata tamanhos', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536 * 1024)).toBe('1,5 MB')
  })
})
