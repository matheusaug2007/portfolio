import type { Cobranca, Trabalho } from '../dados/tipos'
import { diasAte } from './formatos'

export interface Item {
  chave: string
  trabalhoId: string
  tipo: 'passo' | 'prazo' | 'cobranca'
  data: string | null
  projeto: string
  texto: string
  valor?: number
}

/**
 * Junta próximos passos, prazos e cobranças, do mais urgente para o menos.
 * Um projeto aparece uma vez só: o próximo passo usa o prazo do projeto como data.
 */
export function montarAgenda(trabalhos: Trabalho[], cobrancas: Cobranca[]): Item[] {
  const dosProjetos: Item[] = trabalhos
    .filter((t) => {
      const emAberto = t.status === 'ativo' || t.status === 'pausado'
      return (emAberto && t.prazo) || (t.status === 'ativo' && t.proximo_passo)
    })
    .map((t) => ({
      chave: `t${t.id}`,
      trabalhoId: t.id,
      tipo: t.proximo_passo ? 'passo' : 'prazo',
      data: t.prazo,
      projeto: t.nome,
      texto: t.proximo_passo || 'Entrega',
    }))

  const dasCobrancas: Item[] = cobrancas
    .filter((c) => !c.pago_em)
    .map((c) => ({
      chave: `c${c.id}`,
      trabalhoId: c.trabalho_id,
      tipo: 'cobranca',
      data: c.vencimento,
      projeto: trabalhos.find((t) => t.id === c.trabalho_id)?.nome ?? '',
      texto: c.descricao,
      valor: c.valor,
    }))

  return [...dosProjetos, ...dasCobrancas].sort((a, b) =>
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
