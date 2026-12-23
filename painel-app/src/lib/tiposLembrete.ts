import type { TipoLembrete } from '../dados/tipos'
import type { Item } from './agenda'

/** Cores que se leem bem no fundo preto, com o nome para quem usa leitor de tela. */
export const CORES = [
  ['#7aa2f7', 'Azul'],
  ['#5fc4c9', 'Turquesa'],
  ['#83b592', 'Verde'],
  ['#b6d36b', 'Limão'],
  ['#e6b566', 'Amarelo'],
  ['#eb9a6b', 'Laranja'],
  ['#e2827a', 'Vermelho'],
  ['#e891b8', 'Rosa'],
  ['#b89ce0', 'Roxo'],
  ['#c9c9c9', 'Cinza'],
] as const

export const SEM_TIPO = '#c9c9c9'

/** O tipo de um item da agenda: o do lembrete, Prazo e Cobrança para o que vem dos projetos, Conta pessoal para Minhas contas. */
export function tipoDoItem(item: Item, tipos: TipoLembrete[]) {
  if (item.tipo === 'lembrete') return tipos.find((t) => t.id === item.tipoId)
  if (item.tipo === 'conta' || item.tipo === 'acerto') return tipos.find((t) => t.chave === 'conta')
  return tipos.find((t) => t.chave === (item.tipo === 'cobranca' ? 'cobranca' : 'prazo'))
}
