import { describe, expect, it } from 'vitest'
import type { ImageAsset, RawCategory, RawProduct } from '../data/types'
import { buildCategories, buildProducts, filterProducts, finalPrice, relatedProducts, searchProducts, sortProducts } from './catalog'

const img: ImageAsset = { src: '/img/a.webp', srcSet: '', width: 1200, height: 1500, color: '#eee' }
const cats: RawCategory[] = [
  { slug: 'maquiagem', name: 'Maquiagem', subcategories: [{ name: 'Lábios' }, { name: 'Rosto' }] },
  { slug: 'perfumes', name: 'Perfumes' },
  { slug: 'oculta', name: 'Oculta', hidden: true },
]
const raw = (p: Partial<RawProduct> & { slug: string }): RawProduct => ({
  name: p.slug,
  category: 'maquiagem',
  price: 100,
  images: [{ src: img }],
  ...p,
})
const list: RawProduct[] = [
  raw({ slug: 'batom', name: 'Batom Matte', subcategory: 'Lábios', price: 80, salePrice: 60, date: '2026-11-01' }),
  raw({ slug: 'po', name: 'Pó Compacto', subcategory: 'Rosto', price: 120, stock: 'soldout', date: '2026-10-01' }),
  raw({ slug: 'serum', name: 'Sérum Vitamina C', category: 'perfumes', price: 150, date: '2026-11-20', featured: true }),
  raw({ slug: 'escondido', name: 'Escondido', hidden: true }),
]

describe('buildProducts', () => {
  const products = buildProducts(list, ['po'], cats)

  it('remove produtos escondidos', () => {
    expect(products.map((p) => p.slug)).not.toContain('escondido')
  })

  it('aplica a ordem do painel e depois os mais novos', () => {
    expect(products.map((p) => p.slug)).toEqual(['po', 'serum', 'batom'])
  })

  it('preenche nome da categoria, disponibilidade e texto alternativo', () => {
    const po = products.find((p) => p.slug === 'po')!
    expect(po.categoryName).toBe('Maquiagem')
    expect(po.available).toBe(false)
    expect(po.images[0].alt).toBe('Pó Compacto')
  })
})

describe('preços, filtros e ordenação', () => {
  const products = buildProducts(list, [], cats)

  it('usa o preço promocional quando menor que o normal', () => {
    expect(finalPrice({ price: 80, salePrice: 60 })).toBe(60)
    expect(finalPrice({ price: 80, salePrice: 90 })).toBe(80)
    expect(finalPrice({ price: 80, salePrice: null })).toBe(80)
  })

  it('filtra por subcategoria sem diferenciar acentos', () => {
    expect(filterProducts(products, { subcategory: 'labios' }).map((p) => p.slug)).toEqual(['batom'])
  })

  it('filtra por faixa de preço usando o preço final', () => {
    expect(filterProducts(products, { priceRange: '50-100' }).map((p) => p.slug)).toEqual(['batom'])
    expect(filterProducts(products, { priceRange: '100-200' }).map((p) => p.slug).sort()).toEqual(['po', 'serum'])
  })

  it('ordena por preço e por novidade', () => {
    expect(sortProducts(products, 'menor-preco').map((p) => p.slug)).toEqual(['batom', 'po', 'serum'])
    expect(sortProducts(products, 'maior-preco')[0].slug).toBe('serum')
    expect(sortProducts(products, 'novidades')[0].slug).toBe('serum')
  })

  it('na ordem padrão, esgotados vão para o fim', () => {
    expect(sortProducts(products, 'relevancia').at(-1)!.slug).toBe('po')
  })
})

describe('busca', () => {
  const products = buildProducts(list, [], cats)

  it('encontra por nome sem acento', () => {
    expect(searchProducts(products, 'serum').map((p) => p.slug)).toEqual(['serum'])
  })

  it('encontra por categoria', () => {
    expect(searchProducts(products, 'maquiagem').map((p) => p.slug).sort()).toEqual(['batom', 'po'])
  })

  it('exige todas as palavras', () => {
    expect(searchProducts(products, 'batom rosto')).toEqual([])
  })

  it('busca vazia não retorna nada', () => {
    expect(searchProducts(products, '   ')).toEqual([])
  })
})

describe('categorias e relacionados', () => {
  const products = buildProducts(list, [], cats)

  it('esconde categorias ocultas e conta produtos', () => {
    const categories = buildCategories(cats, products)
    expect(categories.map((c) => c.slug)).toEqual(['maquiagem', 'perfumes'])
    expect(categories[0].count).toBe(2)
    expect(categories[0].subcategories).toEqual(['Lábios', 'Rosto'])
  })

  it('relacionados: mesma categoria, só disponíveis, sem o próprio produto', () => {
    const batom = products.find((p) => p.slug === 'batom')!
    const related = relatedProducts(products, batom)
    expect(related.map((p) => p.slug)).not.toContain('batom')
    expect(related.map((p) => p.slug)).not.toContain('po')
  })
})
