import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { linkRastreavel, nomeDaOrigem, resumir, type Registro } from '../src/lib/visitas.ts'

describe('nomeDaOrigem', () => {
  test('dá nome bonito às origens dos links que o painel cria', () => {
    assert.equal(nomeDaOrigem('curriculo'), 'Currículo')
    assert.equal(nomeDaOrigem('cartao-de-visita'), 'Cartão de visita')
    assert.equal(nomeDaOrigem('qr-code'), 'QR code')
    assert.equal(nomeDaOrigem('bio-do-insta'), 'Bio do insta')
  })

  test('mantém nomes já prontos e endereços de site como vieram', () => {
    assert.equal(nomeDaOrigem('Instagram'), 'Instagram')
    assert.equal(nomeDaOrigem('chatgpt.com'), 'chatgpt.com')
  })

  test('sem origem é link direto', () => {
    assert.equal(nomeDaOrigem(''), 'Link direto')
  })
})

describe('linkRastreavel', () => {
  test('vira um endereço do site com a origem marcada, sem acento nem espaço', () => {
    assert.equal(linkRastreavel('Cartão de visita'), 'https://www.matheuscode.dev.br/?utm_source=cartao-de-visita')
    assert.equal(linkRastreavel('  Instagram! '), 'https://www.matheuscode.dev.br/?utm_source=instagram')
  })

  test('sem nome não há link', () => {
    assert.equal(linkRastreavel('  ?! '), '')
  })

  test('o nome do link volta igual na lista de origens', () => {
    const origem = new URL(linkRastreavel('Currículo')).searchParams.get('utm_source')!
    assert.equal(nomeDaOrigem(origem), 'Currículo')
  })
})

describe('origens com conversão', () => {
  const agora = new Date(2026, 11, 23, 15, 0)
  const r = (visitante: string, acao: string, origem = ''): Registro => ({
    quando: new Date(2026, 11, 22, 10, 0).toISOString(), visitante, acao, detalhe: '', origem, aparelho: 'celular',
  })

  test('cada origem diz quantas pessoas vieram e quantas chamaram', () => {
    const resumo = resumir([
      r('a', 'entrou', 'Instagram'), r('a', 'whatsapp'),
      r('b', 'entrou', 'Instagram'),
      r('c', 'entrou', 'curriculo'), r('c', 'orcamento'),
      r('d', 'entrou'),
    ], 7, agora)
    assert.deepEqual(resumo.origens, [
      { nome: 'Instagram', pessoas: 2, chamaram: 1 },
      { nome: 'Currículo', pessoas: 1, chamaram: 1 },
      { nome: 'Link direto', pessoas: 1, chamaram: 0 },
    ])
  })
})
