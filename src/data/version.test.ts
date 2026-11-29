import { describe, expect, it } from 'vitest'
import { type ContentRows, contentFromRows, placeholderContent, rowsVersion } from './rows'
import { contentVersion } from './version'

const settings = [
  { key: 'loja', updated_at: '2026-11-29T03:00:00.123456+00:00' },
  { key: 'home', updated_at: '2026-11-29T03:01:00+00:00' },
]
const categories = [
  { slug: 'maquiagem', updated_at: '2026-11-29T03:02:00+00:00' },
  { slug: 'perfumes', updated_at: '2026-11-29T03:03:00+00:00' },
]
const products = [
  { id: 'a1', updated_at: '2026-11-29T03:04:00+00:00' },
  { id: 'b2', updated_at: '2026-11-29T03:05:00+00:00' },
]

describe('contentVersion', () => {
  const v = contentVersion(settings, categories, products)

  it('é estável e não depende da ordem das linhas', () => {
    expect(contentVersion([...settings].reverse(), [...categories].reverse(), [...products].reverse())).toBe(v)
    expect(v).toMatch(/^[0-9a-z]+-[0-9a-z]+$/)
  })

  it('muda quando algo é alterado, criado, escondido ou excluído', () => {
    const edited = products.map((p, i) => (i === 0 ? { ...p, updated_at: '2026-11-29T04:00:00+00:00' } : p))
    expect(contentVersion(settings, categories, edited)).not.toBe(v)
    expect(contentVersion(settings, categories, [...products, { id: 'c3', updated_at: '2026-11-29T05:00:00+00:00' }])).not.toBe(v)
    expect(contentVersion(settings, categories, products.slice(1))).not.toBe(v)
    expect(contentVersion(settings, categories.slice(1), products)).not.toBe(v)
    expect(contentVersion(settings.slice(1), categories, products)).not.toBe(v)
  })

  it('não confunde a mesma linha em tabelas diferentes', () => {
    expect(contentVersion([], [], [{ id: 'x', updated_at: 't' }])).not.toBe(contentVersion([], [{ slug: 'x', updated_at: 't' }], []))
  })

  it('o código embutido no HTML (toString) calcula o mesmo valor', () => {
    const embedded = new Function(`return (${contentVersion.toString()})`)() as typeof contentVersion
    expect(embedded(settings, categories, products)).toBe(v)
  })
})

describe('contentFromRows / placeholderContent', () => {
  const rows = {
    settings: [{ key: 'loja', value: { name: 'Loja', whatsapp: '5511999999999' }, updated_at: settings[0].updated_at }],
    categories: [],
    products: [],
  } as unknown as ContentRows

  it('guarda a versão dos dados', () => {
    expect(contentFromRows(rows)?.version).toBe(rowsVersion(rows))
  })

  it('loja sem configuração vira conteúdo vazio, sem produtos de exemplo', () => {
    const empty = { settings: [], categories: [], products: [] }
    expect(contentFromRows(empty)).toBeNull()
    const placeholder = placeholderContent(2026, rowsVersion(empty))
    expect(placeholder.placeholder).toBe(true)
    expect(placeholder.products).toHaveLength(0)
    expect(placeholder.version).toBe(rowsVersion(empty))
  })
})
