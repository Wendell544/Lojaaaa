import { describe, expect, it } from 'vitest'
import { describeSelection, fillTemplate, onlyDigits, whatsappUrl } from './whatsapp'

describe('mensagem do WhatsApp', () => {
  const info = { name: 'Batom Matte', price: 64.9, selection: { Cor: 'Rosé', Tamanho: '' }, link: 'https://loja/produto/batom' }

  it('preenche as variáveis do modelo', () => {
    const text = fillTemplate('Olá! Quero {produto}{variacao} — {preco}. {link}', info)
    expect(text).toBe('Olá! Quero Batom Matte (Cor: Rosé) — R$\u00a064,90. https://loja/produto/batom')
  })

  it('sem variação, não deixa espaços ou parênteses sobrando', () => {
    expect(fillTemplate('Quero {produto}{variacao}.', { name: 'Pente', price: 10 })).toBe('Quero Pente.')
  })

  it('aceita o nome da loja', () => {
    expect(fillTemplate('Olá, {loja}!', info, 'Nuance')).toBe('Olá, Nuance!')
  })

  it('descreve só as variações escolhidas', () => {
    expect(describeSelection({ Cor: 'Nude', Tamanho: '30 ml' })).toBe(' (Cor: Nude, Tamanho: 30 ml)')
    expect(describeSelection({})).toBe('')
  })

  it('monta o link com o número só com dígitos e o texto codificado', () => {
    expect(onlyDigits('+55 (11) 99999-9999')).toBe('5511999999999')
    expect(whatsappUrl('+55 11 99999-9999', 'Olá & tchau')).toBe('https://wa.me/5511999999999?text=Ol%C3%A1%20%26%20tchau')
  })
})
