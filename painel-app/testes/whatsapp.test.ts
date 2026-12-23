import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { Acerto } from '../src/dados/tipos.ts'
import { linkDeCobranca, mascaraTelefone } from '../src/lib/whatsapp.ts'

const acerto = (campos: Partial<Acerto>): Acerto => ({
  id: 'a1', pessoa: 'Maria Souza', valor: 50, eu_devo: false, data: null, anotacao: '', acertado_em: null,
  telefone: '(11) 91234-5678', ...campos,
})

const mensagem = (link: string) => decodeURIComponent(link.split('text=')[1]).replace(/\u00a0/g, ' ')

describe('linkDeCobranca', () => {
  test('abre o WhatsApp do número com DDD e o 55 na frente', () => {
    assert.ok(linkDeCobranca(acerto({}))?.startsWith('https://wa.me/5511912345678?text='))
  })

  test('a mensagem chama pela primeira palavra do nome e traz o valor', () => {
    assert.equal(mensagem(linkDeCobranca(acerto({}))!), 'Oi, Maria! Passando para lembrar dos R$ 50 que combinamos. Obrigado!')
  })

  test('com data, a mensagem diz até quando', () => {
    assert.match(mensagem(linkDeCobranca(acerto({ data: '2026-12-30', valor: 50.5 }))!), /R\$ 50,50 que combinamos até 30 de dezembro\./)
  })

  test('sem link quando eu devo, já foi acertado, ou o telefone não serve', () => {
    assert.equal(linkDeCobranca(acerto({ eu_devo: true })), null)
    assert.equal(linkDeCobranca(acerto({ acertado_em: '2026-12-01' })), null)
    assert.equal(linkDeCobranca(acerto({ telefone: '' })), null)
    assert.equal(linkDeCobranca(acerto({ telefone: '1234-5678' })), null)
  })
})

describe('mascaraTelefone', () => {
  test('vai formatando conforme digita', () => {
    assert.equal(mascaraTelefone(''), '')
    assert.equal(mascaraTelefone('1'), '(1')
    assert.equal(mascaraTelefone('119'), '(11) 9')
    assert.equal(mascaraTelefone('1112345678'), '(11) 1234-5678')
    assert.equal(mascaraTelefone('11912345678'), '(11) 91234-5678')
  })

  test('ignora o que não é número e passa de 11 dígitos', () => {
    assert.equal(mascaraTelefone('(11) 91234-5678 99'), '(11) 91234-5678')
    assert.equal(mascaraTelefone('abc'), '')
  })
})
