import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { Acerto, Conta } from '../src/dados/tipos.ts'
import { alternar, ajustarEdicao, contaSeguinte, contasDepoisDoCarregar, daSemana, ehDuplicata, historico, listaAPagar, proximoVencimento, resumo, textoDaParcela, ultimaParcela } from '../src/lib/contas.ts'

const conta = (campos: Partial<Conta>): Conta => ({
  id: 'c1',
  nome: 'Luz',
  valor: 100,
  vencimento: '2026-12-10',
  repete_todo_mes: false,
  anotacao: '',
  paga_em: null,
  veio_de: null,
  dia_do_vencimento: Number((campos.vencimento ?? '2026-12-10').slice(8)),
  categoria_id: null,
  parcela: null,
  parcelas: null,
  ...campos,
})

const acerto = (campos: Partial<Acerto>): Acerto => ({
  id: 'a1',
  pessoa: 'João',
  valor: 100,
  eu_devo: true,
  data: null,
  anotacao: '',
  acertado_em: null,
  telefone: '',
  ...campos,
})

describe('proximoVencimento', () => {
  test('mesmo dia no mês seguinte, passando de dezembro para janeiro', () => {
    assert.equal(proximoVencimento('2026-12-10'), '2027-01-10')
  })

  test('dia que não existe no mês seguinte vira o último dia dele', () => {
    assert.equal(proximoVencimento('2027-01-31'), '2027-02-28')
    assert.equal(proximoVencimento('2028-01-31'), '2028-02-29')
    assert.equal(proximoVencimento('2026-03-31'), '2026-04-30')
  })
})

describe('contaSeguinte', () => {
  test('conta a partir do vencimento, não do dia em que foi paga', () => {
    const paga = conta({ id: 'original', vencimento: '2026-11-10', paga_em: '2026-12-05', repete_todo_mes: true, anotacao: 'débito' })
    const seguinte = contaSeguinte(paga, 'nova')
    assert.deepEqual(seguinte, {
      ...paga,
      id: 'nova',
      vencimento: '2026-12-10',
      paga_em: null,
      veio_de: 'original',
    })
  })
})

describe('contaSeguinte ao longo dos meses', () => {
  test('conta do dia 31 volta para o 31 depois de fevereiro', () => {
    let atual = conta({ id: 'jan', vencimento: '2027-01-31', repete_todo_mes: true })
    const datas = []
    for (const id of ['fev', 'mar', 'abr']) {
      atual = contaSeguinte(atual, id)
      datas.push(atual.vencimento)
    }
    assert.deepEqual(datas, ['2027-02-28', '2027-03-31', '2027-04-30'])
  })
})

describe('resumo', () => {
  test('soma o que vence até o fim do mês, atrasadas de meses anteriores incluídas', () => {
    const contas = [
      conta({ id: '1', vencimento: '2026-11-05', valor: 100 }),
      conta({ id: '2', vencimento: '2026-12-30', valor: 50 }),
      conta({ id: '3', vencimento: '2027-01-02', valor: 999 }),
      conta({ id: '4', vencimento: '2026-12-01', valor: 70, paga_em: '2026-12-01' }),
    ]
    const acertos = [
      acerto({ id: '1', eu_devo: true, valor: 300 }),
      acerto({ id: '2', eu_devo: false, valor: 150 }),
      acerto({ id: '3', eu_devo: true, valor: 40, acertado_em: '2026-12-02' }),
    ]
    assert.deepEqual(resumo(contas, acertos, '2026-12-23'), { aPagar: 150, atrasadas: 1, euDevo: 300, meDevem: 150 })
  })
})

describe('daSemana', () => {
  test('soma as não pagas até daqui a 7 dias, com as atrasadas', () => {
    const contas = [
      conta({ id: '1', vencimento: '2026-12-20', valor: 10 }),
      conta({ id: '2', vencimento: '2026-12-30', valor: 20 }),
      conta({ id: '3', vencimento: '2026-12-31', valor: 40 }),
    ]
    assert.deepEqual(daSemana(contas, '2026-12-23'), { valor: 30, atrasadas: 1 })
  })
})

describe('historico', () => {
  test('agrupa as pagas pelo mês do pagamento, o mais recente primeiro', () => {
    const contas = [
      conta({ id: 'nov', paga_em: '2026-11-03', valor: 10 }),
      conta({ id: 'dez1', paga_em: '2026-12-01', valor: 20 }),
      conta({ id: 'dez15', paga_em: '2026-12-15', valor: 5 }),
      conta({ id: 'aberta', valor: 999 }),
    ]
    const meses = historico(contas)
    assert.deepEqual(
      meses.map(({ mes, total }) => ({ mes, total })),
      [
        { mes: '2026-12', total: 25 },
        { mes: '2026-11', total: 10 },
      ],
    )
    assert.deepEqual(meses[0].contas.map((c) => c.id), ['dez15', 'dez1'])
  })
})

describe('alternar', () => {
  const luz = conta({ id: 'luz', vencimento: '2026-12-10', repete_todo_mes: true })

  test('pagar uma que repete cria a do mês seguinte', () => {
    const r = alternar([luz], 'luz', '2026-12-08', 'nova')
    assert.equal(r.contas.find((c) => c.id === 'luz')?.paga_em, '2026-12-08')
    assert.equal(r.criada?.vencimento, '2027-01-10')
    assert.equal(r.criada?.veio_de, 'luz')
    assert.equal(r.apagada, null)
    assert.equal(r.contas.length, 2)
  })

  test('pagar uma que não repete não cria nada', () => {
    const r = alternar([conta({ id: 'x' })], 'x', '2026-12-08', 'nova')
    assert.equal(r.criada, null)
    assert.equal(r.contas.length, 1)
  })

  test('reabrir apaga a do mês seguinte que ainda não foi paga', () => {
    const paga = alternar([luz], 'luz', '2026-12-08', 'nova').contas
    const r = alternar(paga, 'luz', '2026-12-08', 'outra')
    assert.equal(r.apagada, 'nova')
    assert.deepEqual(r.contas.map((c) => [c.id, c.paga_em]), [['luz', null]])
  })

  test('reabrir não apaga a do mês seguinte se ela já foi paga', () => {
    const contas = [
      conta({ id: 'luz', repete_todo_mes: true, paga_em: '2026-12-08' }),
      conta({ id: 'jan', veio_de: 'luz', paga_em: '2027-01-09' }),
    ]
    const r = alternar(contas, 'luz', '2027-01-10', 'outra')
    assert.equal(r.apagada, null)
    assert.equal(r.contas.length, 2)
  })

  test('pagar, desfazer e pagar de novo deixa uma conta só no mês seguinte', () => {
    let contas = [luz]
    contas = alternar(contas, 'luz', '2026-12-08', 'n1').contas
    contas = alternar(contas, 'luz', '2026-12-08', 'n2').contas
    contas = alternar(contas, 'luz', '2026-12-08', 'n3').contas
    assert.equal(contas.filter((c) => c.veio_de === 'luz').length, 1)
  })

  test('pagar de novo quando a seguinte ainda existe não cria outra', () => {
    const contas = [luz, conta({ id: 'jan', veio_de: 'luz', vencimento: '2027-01-10' })]
    const r = alternar(contas, 'luz', '2026-12-08', 'nova')
    assert.equal(r.criada, null)
    assert.equal(r.contas.length, 2)
  })
})

describe('ajustarEdicao', () => {
  const fevereiro = conta({ vencimento: '2027-02-28', dia_do_vencimento: 31, repete_todo_mes: true })

  test('mudar só o valor mantém o dia guardado', () => {
    assert.deepEqual(ajustarEdicao(fevereiro, { valor: 90, vencimento: '2027-02-28' }), { valor: 90, vencimento: '2027-02-28' })
  })

  test('mudar o vencimento muda o dia dos próximos meses', () => {
    assert.deepEqual(ajustarEdicao(fevereiro, { vencimento: '2027-02-15' }), { vencimento: '2027-02-15', dia_do_vencimento: 15 })
  })
})

describe('listaAPagar', () => {
  const base = (id: string, vencimento: string, paga_em: string | null = null): Conta => ({
    id, nome: 'Fatura', valor: 800, vencimento, repete_todo_mes: true, anotacao: '', paga_em, veio_de: null, dia_do_vencimento: 7,
  })

  test('a conta paga agora continua no mesmo lugar, para o próximo clique desfazer', () => {
    const contas = [base('jan', '2027-01-07'), base('dez', '2026-12-07', '2026-12-23')]
    assert.deepEqual(listaAPagar(contas, ['dez']).map((c) => c.id), ['dez', 'jan'])
  })

  test('as pagas antes desta visita não aparecem', () => {
    const contas = [base('jan', '2027-01-07'), base('dez', '2026-12-07', '2026-12-23')]
    assert.deepEqual(listaAPagar(contas, []).map((c) => c.id), ['jan'])
  })
})

describe('ehDuplicata', () => {
  test('reconhece o erro do banco para "já existe" (23505)', () => {
    assert.equal(ehDuplicata({ code: '23505', message: 'duplicate key value violates unique constraint' }), true)
  })

  test('outros erros e valores vazios não contam', () => {
    assert.equal(ehDuplicata({ code: '42501', message: 'permission denied' }), false)
    assert.equal(ehDuplicata(new Error('rede')), false)
    assert.equal(ehDuplicata(null), false)
    assert.equal(ehDuplicata(undefined), false)
  })
})

describe('contasDepoisDoCarregar', () => {
  const conta: Conta = {
    id: 'a', nome: 'Luz', valor: 100, vencimento: '2027-01-10', repete_todo_mes: false,
    anotacao: '', paga_em: null, veio_de: null, dia_do_vencimento: 10,
  }

  test('com o carregamento certo, usa o que veio do banco', () => {
    assert.deepEqual(contasDepoisDoCarregar([conta], [], false), [])
  })

  test('com o carregamento falhando, mantém o que a tela já tinha', () => {
    assert.deepEqual(contasDepoisDoCarregar([conta], [], true), [conta])
  })
})

describe('parcelas', () => {
  const parcelada = (parcela: number, parcelas = 12) =>
    conta({ id: `p${parcela}`, vencimento: '2026-12-10', repete_todo_mes: true, parcela, parcelas, categoria_id: 'cat1' })

  test('a parcela do mês seguinte nasce com a parcela + 1 e a mesma categoria', () => {
    const seguinte = contaSeguinte(parcelada(3), 'novo')
    assert.equal(seguinte.parcela, 4)
    assert.equal(seguinte.parcelas, 12)
    assert.equal(seguinte.categoria_id, 'cat1')
  })

  test('conta sem parcelas continua sem parcelas no mês seguinte', () => {
    const seguinte = contaSeguinte(conta({ repete_todo_mes: true }), 'novo')
    assert.equal(seguinte.parcela, null)
    assert.equal(seguinte.parcelas, null)
  })

  test('pagar a penúltima cria a última', () => {
    const r = alternar([parcelada(11)], 'p11', '2026-12-10', 'novo')
    assert.equal(r.criada?.parcela, 12)
  })

  test('pagar a última parcela não cria a do mês seguinte', () => {
    const r = alternar([parcelada(12)], 'p12', '2026-12-10', 'novo')
    assert.equal(r.criada, null)
    assert.equal(r.contas.length, 1)
    assert.equal(r.contas[0].paga_em, '2026-12-10')
  })

  test('ultimaParcela só vale com parcelas e na de número igual ao total', () => {
    assert.equal(ultimaParcela(parcelada(12)), true)
    assert.equal(ultimaParcela(parcelada(11)), false)
    assert.equal(ultimaParcela(conta({ repete_todo_mes: true })), false)
  })

  test('textoDaParcela: "3 de 12" ou nada', () => {
    assert.equal(textoDaParcela(parcelada(3)), '3 de 12')
    assert.equal(textoDaParcela(conta({})), null)
  })
})

describe('historico por categoria', () => {
  test('soma por categoria em cada mês, da maior para a menor, e sem categoria à parte', () => {
    const lista = [
      conta({ id: '1', valor: 100, paga_em: '2026-12-05', categoria_id: 'moradia' }),
      conta({ id: '2', valor: 300, paga_em: '2026-12-06', categoria_id: 'cartao' }),
      conta({ id: '3', valor: 50, paga_em: '2026-12-07', categoria_id: 'moradia' }),
      conta({ id: '4', valor: 20, paga_em: '2026-12-08' }),
      conta({ id: '5', valor: 70, paga_em: '2026-11-30', categoria_id: 'moradia' }),
    ]
    const [dezembro, novembro] = historico(lista)
    assert.deepEqual(dezembro.porCategoria, [
      { categoria_id: 'cartao', total: 300 },
      { categoria_id: 'moradia', total: 150 },
      { categoria_id: null, total: 20 },
    ])
    assert.deepEqual(novembro.porCategoria, [{ categoria_id: 'moradia', total: 70 }])
  })
})
