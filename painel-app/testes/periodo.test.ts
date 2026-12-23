import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { arrumarPeriodo, diaDepois, diasDoPeriodo, estaNoDia, textoDoPeriodo } from '../src/lib/periodo.ts'
import { montarAgenda } from '../src/lib/agenda.ts'
import type { Lembrete } from '../src/dados/tipos.ts'

describe('dias de um período', () => {
  test('lista do primeiro ao último dia, virando o mês e o ano', () => {
    assert.deepEqual(diasDoPeriodo('2026-12-30', '2027-01-02'), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  })

  test('férias do dia 1 ao 15 têm 15 dias', () => {
    assert.equal(diasDoPeriodo('2027-01-01', '2027-01-15').length, 15)
  })

  test('sem último dia é um dia só', () => {
    assert.deepEqual(diasDoPeriodo('2027-01-01', null), ['2027-01-01'])
  })

  test('diaDepois anda no calendário', () => {
    assert.equal(diaDepois('2027-02-28', 1), '2027-03-01')
    assert.equal(diaDepois('2027-01-15', -14), '2027-01-01')
  })
})

describe('estaNoDia', () => {
  const ferias = { data: '2027-01-01', ultimo_dia: '2027-01-15' }
  test('vale do primeiro ao último dia, inclusive', () => {
    assert.equal(estaNoDia(ferias, '2027-01-01'), true)
    assert.equal(estaNoDia(ferias, '2027-01-08'), true)
    assert.equal(estaNoDia(ferias, '2027-01-15'), true)
    assert.equal(estaNoDia(ferias, '2027-01-16'), false)
    assert.equal(estaNoDia(ferias, '2026-12-31'), false)
  })
  test('lembrete de um dia só vale naquele dia', () => {
    assert.equal(estaNoDia({ data: '2027-01-01' }, '2027-01-01'), true)
    assert.equal(estaNoDia({ data: '2027-01-01', ultimo_dia: null }, '2027-01-02'), false)
  })
})

describe('arrumarPeriodo', () => {
  test('fim antes do começo: troca os dois', () => {
    assert.deepEqual(arrumarPeriodo('2027-01-15', '2027-01-01'), { data: '2027-01-01', ultimo_dia: '2027-01-15' })
  })
  test('fim igual ao começo vira um dia só', () => {
    assert.deepEqual(arrumarPeriodo('2027-01-01', '2027-01-01'), { data: '2027-01-01', ultimo_dia: null })
  })
  test('período certo fica como está', () => {
    assert.deepEqual(arrumarPeriodo('2027-01-01', '2027-01-15'), { data: '2027-01-01', ultimo_dia: '2027-01-15' })
  })
})

describe('textoDoPeriodo', () => {
  test('mesmo mês: "1 a 15 jan"', () => {
    assert.equal(textoDoPeriodo('2027-01-01', '2027-01-15'), '1 a 15 jan')
  })
  test('meses diferentes: "28 dez a 3 jan"', () => {
    assert.equal(textoDoPeriodo('2026-12-28', '2027-01-03'), '28 dez a 3 jan')
  })
})

describe('período na agenda (Início)', () => {
  const lembrete = (campos: Partial<Lembrete>): Lembrete => ({
    id: 'f', titulo: 'Férias', data: '2027-01-01', ultimo_dia: '2027-01-15', horario: null, anotacao: '',
    trabalho_id: null, tipo_id: null, feito: false, ...campos,
  })
  const agenda = (l: Lembrete, dia: string) => montarAgenda([], [], [l], [], [], dia)

  test('antes de começar, aparece no primeiro dia', () => {
    const [item] = agenda(lembrete({}), '2026-12-20')
    assert.equal(item.data, '2027-01-01')
    assert.equal(item.ate, '2027-01-15')
  })

  test('durante o período, aparece como de hoje, e não como atrasado', () => {
    const [item] = agenda(lembrete({}), '2027-01-08')
    assert.equal(item.data, '2027-01-08')
  })

  test('depois do último dia, sai da agenda sem virar atrasado', () => {
    assert.equal(agenda(lembrete({}), '2027-01-16').length, 0)
  })

  test('lembrete de um dia continua como antes', () => {
    const [item] = agenda(lembrete({ ultimo_dia: null }), '2027-01-08')
    assert.equal(item.data, '2027-01-01')
    assert.equal(item.ate, undefined)
  })
})
