import type { Acerto, Cobranca, Conta, Lembrete, Trabalho } from '../dados/tipos'
import { diaEMes, diasAte, hoje } from './formatos.ts'

export interface Item {
  chave: string
  /** Para onde o toque leva. */
  destino: string
  tipo: 'passo' | 'prazo' | 'cobranca' | 'lembrete' | 'conta' | 'acerto'
  data: string | null
  /** O destaque da linha: o projeto ou, num lembrete, o título dele (numa conta, o nome; num acerto, a pessoa). */
  projeto: string
  texto: string
  valor?: number
  /** Só nos lembretes. */
  tipoId?: string | null
  /** Só nos lembretes de vários dias: o último dia. */
  ate?: string
}

/**
 * Junta próximos passos, prazos, cobranças, lembretes a fazer e o financeiro pessoal (contas a pagar
 * e acertos com data), do mais urgente para o menos.
 * Um projeto aparece uma vez só: o próximo passo usa o prazo do projeto como data.
 */
export function montarAgenda(
  trabalhos: Trabalho[],
  cobrancas: Cobranca[],
  lembretes: Lembrete[] = [],
  contas: Conta[] = [],
  acertos: Acerto[] = [],
  dia = hoje(),
): Item[] {
  const dosProjetos: Item[] = trabalhos
    .filter((t) => {
      const emAberto = t.status === 'ativo' || t.status === 'pausado'
      return (emAberto && t.prazo) || (t.status === 'ativo' && t.proximo_passo)
    })
    .map((t) => ({
      chave: `t${t.id}`,
      destino: `/projeto/${t.id}`,
      tipo: t.proximo_passo ? 'passo' : 'prazo',
      data: t.prazo,
      projeto: t.nome,
      texto: t.proximo_passo || 'Entrega',
    }))

  const dasCobrancas: Item[] = cobrancas
    .filter((c) => !c.pago_em)
    .map((c) => ({
      chave: `c${c.id}`,
      destino: `/projeto/${c.trabalho_id}`,
      tipo: 'cobranca',
      data: c.vencimento,
      projeto: trabalhos.find((t) => t.id === c.trabalho_id)?.nome ?? '',
      texto: c.descricao,
      valor: c.valor,
    }))

  // Vários dias (férias): enquanto dura, aparece como de hoje; quando acaba, sai sem virar atrasado.
  const dosLembretes: Item[] = lembretes
    .filter((l) => !l.feito && !(l.ultimo_dia && l.ultimo_dia < dia))
    .sort((a, b) => (a.horario ?? '').localeCompare(b.horario ?? ''))
    .map((l) => {
      const ate = l.ultimo_dia && l.ultimo_dia > l.data ? l.ultimo_dia : null
      const data = ate && l.data < dia ? dia : l.data
      return {
        chave: `l${l.id}`,
        destino: `/calendario?dia=${data}`,
        tipo: 'lembrete',
        tipoId: l.tipo_id,
        data,
        ...(ate ? { ate } : {}),
        projeto: l.titulo,
        texto: [ate && `até ${diaEMes(ate)}`, l.horario, trabalhos.find((t) => t.id === l.trabalho_id)?.nome]
          .filter(Boolean)
          .join(' · '),
      }
    })

  const dasContas: Item[] = contas
    .filter((c) => !c.paga_em)
    .map((c) => ({
      chave: `p${c.id}`,
      destino: '/contas',
      tipo: 'conta',
      data: c.vencimento,
      projeto: c.nome,
      texto: 'Conta pessoal',
      valor: c.valor,
    }))

  const dosAcertos: Item[] = acertos
    .filter((a) => !a.acertado_em && a.data)
    .map((a) => ({
      chave: `a${a.id}`,
      destino: '/contas',
      tipo: 'acerto',
      data: a.data,
      projeto: a.pessoa,
      texto: a.eu_devo ? 'Você deve' : 'Te deve',
      valor: a.valor,
    }))

  return [...dosLembretes, ...dosProjetos, ...dasCobrancas, ...dasContas, ...dosAcertos].sort((a, b) =>
    (a.data ?? '9').localeCompare(b.data ?? '9'),
  )
}

export function agrupar(itens: Item[]) {
  const grupo = (item: Item) => {
    if (!item.data) return 'Depois'
    const dias = diasAte(item.data)
    if (dias < 0) return 'Atrasado'
    return dias <= 7 ? 'Esta semana' : 'Depois'
  }

  return ['Atrasado', 'Esta semana', 'Depois']
    .map((nome) => ({ nome, itens: itens.filter((item) => grupo(item) === nome) }))
    .filter(({ itens }) => itens.length > 0)
}
