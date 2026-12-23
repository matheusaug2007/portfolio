// Regras de Minhas contas: vencimentos, somas e histórico.
// Só "import type" aqui: os testes rodam este arquivo direto no Node, sem empacotador.
// Datas sempre como "2026-12-23"; o dia de hoje vem de quem chama.
import type { Acerto, Conta } from '../dados/tipos'

const partes = (iso: string) => iso.split('-').map(Number) as [number, number, number]

const paraISO = (data: Date) => data.toISOString().slice(0, 10)

function somarDias(iso: string, dias: number) {
  const [ano, mes, dia] = partes(iso)
  return paraISO(new Date(Date.UTC(ano, mes - 1, dia + dias)))
}

/** O último dia do mês de uma data: "2026-12-23" → "2026-12-31". */
function fimDoMes(iso: string) {
  const [ano, mes] = partes(iso)
  return paraISO(new Date(Date.UTC(ano, mes, 0)))
}

/**
 * O dia `dia` do mês seguinte ao do vencimento; se o mês for mais curto, o último dia dele.
 * Sem `dia`, usa o dia do próprio vencimento.
 */
export function proximoVencimento(vencimento: string, dia = partes(vencimento)[2]): string {
  const [ano, mes] = partes(vencimento)
  const ultimo = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  return paraISO(new Date(Date.UTC(ano, mes, Math.min(dia, ultimo))))
}

/** A conta do mês seguinte de uma que repete, a partir do vencimento (não do dia em que foi paga). */
export function contaSeguinte(conta: Conta, id: string): Conta {
  const vencimento = proximoVencimento(conta.vencimento, conta.dia_do_vencimento)
  const parcela = conta.parcela === null ? null : conta.parcela + 1
  return { ...conta, id, vencimento, parcela, paga_em: null, veio_de: conta.id }
}

/** Conta parcelada que está na última parcela: depois dela não nasce outra. */
export const ultimaParcela = (conta: Conta) =>
  conta.parcela !== null && conta.parcelas !== null && conta.parcela >= conta.parcelas

/** "3 de 12" para conta parcelada; null para as outras. */
export const textoDaParcela = (conta: Conta) =>
  conta.parcela !== null && conta.parcelas !== null ? `${conta.parcela} de ${conta.parcelas}` : null

/** Ao editar: só um vencimento novo muda o dia em que a conta vence nos próximos meses. */
export function ajustarEdicao(conta: Conta, mudancas: Partial<Omit<Conta, 'id'>>): Partial<Omit<Conta, 'id'>> {
  if (!mudancas.vencimento || mudancas.vencimento === conta.vencimento) return mudancas
  return { ...mudancas, dia_do_vencimento: partes(mudancas.vencimento)[2] }
}

/**
 * Paga ou reabre a conta `id`. Pagar uma que repete cria a do mês seguinte (com o código `novoId`),
 * a não ser que ela já exista. Reabrir apaga essa do mês seguinte, se ainda não foi paga.
 * Devolve a lista nova e o que mudou além da própria conta, para gravar no banco.
 */
export function alternar(contas: Conta[], id: string, hoje: string, novoId: string) {
  const conta = contas.find((c) => c.id === id)
  if (!conta) return { contas, criada: null, apagada: null }
  const seguinte = contas.find((c) => c.veio_de === id)

  if (conta.paga_em) {
    const apagada = seguinte && !seguinte.paga_em ? seguinte.id : null
    const lista = contas.filter((c) => c.id !== apagada).map((c) => (c.id === id ? { ...c, paga_em: null } : c))
    return { contas: lista, criada: null, apagada }
  }

  const paga = { ...conta, paga_em: hoje }
  const criada = conta.repete_todo_mes && !seguinte && !ultimaParcela(conta) ? contaSeguinte(conta, novoId) : null
  const lista = contas.map((c) => (c.id === id ? paga : c))
  return { contas: criada ? [...lista, criada] : lista, criada, apagada: null }
}

const somar =<T extends { valor: number }>(lista: T[]) => lista.reduce((soma, item) => soma + item.valor, 0)

/** O topo da aba: quanto vence até o fim do mês (atrasadas incluídas) e quanto há para acertar. */
export function resumo(contas: Conta[], acertos: Acerto[], hoje: string) {
  const abertas = contas.filter((c) => !c.paga_em)
  const emAberto = acertos.filter((a) => !a.acertado_em)
  return {
    aPagar: somar(abertas.filter((c) => c.vencimento <= fimDoMes(hoje))),
    atrasadas: abertas.filter((c) => c.vencimento < hoje).length,
    euDevo: somar(emAberto.filter((a) => a.eu_devo)),
    meDevem: somar(emAberto.filter((a) => !a.eu_devo)),
  }
}

/** O cartão do Início: o que vence até daqui a 7 dias, atrasadas incluídas. */
export function daSemana(contas: Conta[], hoje: string) {
  const limite = somarDias(hoje, 7)
  const proximas = contas.filter((c) => !c.paga_em && c.vencimento <= limite)
  return { valor: somar(proximas), atrasadas: proximas.filter((c) => c.vencimento < hoje).length }
}

/** Quanto foi pago em cada categoria, da que mais pesou para a que menos; as sem categoria (null) entram como uma só. */
function porCategoria(lista: Conta[]) {
  const totais = new Map<string | null, number>()
  for (const c of lista) totais.set(c.categoria_id, (totais.get(c.categoria_id) ?? 0) + c.valor)
  return [...totais]
    .map(([categoria_id, total]) => ({ categoria_id, total }))
    .sort((a, b) => b.total - a.total)
}

/** As contas pagas, por mês do pagamento ("2026-12"), do mais recente para o mais antigo. */
export function historico(contas: Conta[]) {
  const pagas = contas
    .filter((c): c is Conta & { paga_em: string } => Boolean(c.paga_em))
    .sort((a, b) => b.paga_em.localeCompare(a.paga_em))
  const meses = new Map<string, Conta[]>()
  for (const c of pagas) {
    const mes = c.paga_em.slice(0, 7)
    meses.set(mes, [...(meses.get(mes) ?? []), c])
  }
  return [...meses].map(([mes, lista]) => ({ mes, total: somar(lista), contas: lista, porCategoria: porCategoria(lista) }))
}

/**
 * A lista "A pagar": as abertas e as que foram pagas nesta visita à aba, do vencimento mais perto ao mais longe.
 * A paga agora fica no mesmo lugar (riscada) para um segundo clique desfazer, em vez de pagar a do mês seguinte.
 */
export function listaAPagar(contas: Conta[], pagasAgora: string[]) {
  return contas
    .filter((c) => !c.paga_em || pagasAgora.includes(c.id))
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento))
}

/** O erro do banco para "isso já existe" (índice único), por exemplo a conta do mês seguinte criada em outro aparelho. */
export const ehDuplicata = (erro: unknown) =>
  typeof erro === 'object' && erro !== null && (erro as { code?: unknown }).code === '23505'

/** Depois de buscar no banco: se a busca falhou, vale o que a tela já tinha, não a lista vazia. */
export const contasDepoisDoCarregar = <T>(daTela: T[], doBanco: T[], falhou: boolean) => (falhou ? daTela : doBanco)
