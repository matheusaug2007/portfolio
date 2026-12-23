import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { espera } from '../src/lib/formatos.ts'

// "agora" fixo: 23 de dezembro de 2026, 15h no horário do aparelho
const agora = new Date(2026, 11, 23, 15, 0)
const em = (dia: number, hora: number) => new Date(2026, 11, dia, hora, 0).toISOString()

describe('espera de um orçamento', () => {
  test('chegou hoje: ainda não está parado', () => {
    assert.deepEqual(espera(em(23, 9), agora), { dias: 0, texto: 'chegou hoje', parado: false })
  })

  test('conta dias do calendário, não 24 horas', () => {
    // chegou ontem às 23h: menos de 24 horas, mas já é "1 dia"
    assert.deepEqual(espera(em(22, 23), agora), { dias: 1, texto: 'esperando há 1 dia', parado: false })
  })

  test('com 2 dias ou mais, está parado', () => {
    assert.deepEqual(espera(em(21, 10), agora), { dias: 2, texto: 'esperando há 2 dias', parado: true })
    assert.equal(espera(em(13, 10), agora).texto, 'esperando há 10 dias')
  })
})
