import { describe, expect, it } from 'vitest'
import { discountPercent, formatPrice, normalize, plainText } from './format'
import { headHtml } from './seo'

describe('formatação', () => {
  it('formata preço em reais', () => {
    expect(formatPrice(1234.5)).toBe('R$\u00a01.234,50')
  })

  it('normaliza acentos e espaços', () => {
    expect(normalize('  Sérum   Vitamina ')).toBe('serum vitamina')
  })

  it('calcula o desconto', () => {
    expect(discountPercent(100, 80)).toBe(20)
    expect(discountPercent(100, null)).toBe(0)
    expect(discountPercent(100, 120)).toBe(0)
  })

  it('tira o Markdown para descrições do Google', () => {
    expect(plainText('Um **batom** com [link](https://x.com)\n\n- item')).toBe('Um batom com link item')
  })
})

describe('SEO', () => {
  it('escapa textos e gera as tags de compartilhamento', () => {
    const html = headHtml({
      title: 'Batom "Rosé" <novo>',
      description: 'Descrição',
      url: 'https://loja.com/produto/batom',
      image: 'https://loja.com/og/produto-batom.jpg',
      type: 'product',
      jsonLd: [{ '@type': 'Product', name: '</script>' }],
      siteName: 'Loja',
    })
    expect(html).toContain('<title>Batom &quot;Rosé&quot; &lt;novo&gt;</title>')
    expect(html).toContain('<meta property="og:image" content="https://loja.com/og/produto-batom.jpg" />')
    expect(html).toContain('<meta property="og:type" content="product" />')
    expect(html).not.toContain('</script>"')
    expect(html).toContain('\\u003c/script>')
  })
})
