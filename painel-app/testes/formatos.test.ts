import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { lerValor, mascaraValor } from '../src/lib/formatos.ts'

describe('mascaraValor', () => {
  test('os números digitados entram pelos centavos', () => {
    assert.equal(mascaraValor('8'), '0,08')
    assert.equal(mascaraValor('80'), '0,80')
    assert.equal(mascaraValor('800'), '8,00')
    assert.equal(mascaraValor('80000'), '800,00')
  })

  test('põe ponto nos milhares e ignora o que não é número', () => {
    assert.equal(mascaraValor('123456'), '1.234,56')
    assert.equal(mascaraValor('R$ 1.234,567'), '12.345,67')
  })

  test('apagar tudo deixa o campo vazio', () => {
    assert.equal(mascaraValor(''), '')
    assert.equal(mascaraValor('0,0'), '')
  })

  test('o valor com máscara é lido certo', () => {
    assert.equal(lerValor(mascaraValor('123456')), 1234.56)
    assert.equal(lerValor(mascaraValor('80000')), 800)
  })
})
